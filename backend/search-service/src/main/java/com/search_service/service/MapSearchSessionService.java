package com.search_service.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.search_service.dto.MapPackageSearchDTO;
import com.search_service.dto.MapProviderSearchRequestDTO;
import com.search_service.dto.MapProviderSearchResponseDTO;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Snapshot of ranked results; only visible pages are enriched. */
@Slf4j
@Service
@RequiredArgsConstructor
public class MapSearchSessionService {
    private static final int SIZE = 12;
    private final MapProviderSearchService searchService;
    private final Cache<String, Snapshot> sessions = Caffeine.newBuilder()
            .expireAfterAccess(Duration.ofMinutes(10))
            .expireAfterWrite(Duration.ofMinutes(30))
            .maximumWeight(100_000)
            .weigher((String key, Snapshot s) -> s.weight)
            .build();

    public record ResultPage(List<MapProviderSearchResponseDTO> content, int page,
                             int size, int total, boolean hasNext) {}
    public record InitialResult(String searchId, int totalProviders, int totalServices,
                                List<MapProviderSearchResponseDTO> markers,
                                ResultPage providers, ResultPage services) {}
    private static final class Snapshot {
        final Long owner;
        final Double lat, lon;
        final List<MapProviderSearchResponseDTO> providers, services;
        final int weight;
        final Map<Long, Double> distances = new HashMap<>();
        final Map<String, ResultPage> pages = new HashMap<>();
        Snapshot(Long owner, Double lat, Double lon, List<MapProviderSearchResponseDTO> providers,
                 List<MapProviderSearchResponseDTO> services, int weight) {
            this.owner = owner; this.lat = lat; this.lon = lon;
            this.providers = providers; this.services = services; this.weight = weight;
        }
    }

    public InitialResult start(MapProviderSearchRequestDTO request, Long owner) {
        long started = System.nanoTime();
        if (request == null || !valid(request.getLatitude(), -90, 90)
                || !valid(request.getLongitude(), -180, 180)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vị trí tìm kiếm không hợp lệ");
        }
        var ranked = searchService.searchCandidates(request);
        var providers = new ArrayList<MapProviderSearchResponseDTO>();
        var services = new ArrayList<MapProviderSearchResponseDTO>();
        Set<Long> seenProviders = new HashSet<>();
        for (var provider : ranked) {
            if (provider == null || provider.getProviderId() == null || !seenProviders.add(provider.getProviderId())) continue;
            // Same grouping and price selection as groupServicesByLowestPrice in web.
            Map<String, MapPackageSearchDTO> grouped = new LinkedHashMap<>();
            for (var pkg : provider.getPackages()) {
                String key = pkg.getServiceId() != null ? pkg.getServiceId().toString()
                        : Objects.toString(pkg.getServiceName(), "Dịch vụ");
                var previous = grouped.get(key);
                BigDecimal price = price(pkg, provider);
                BigDecimal old = previous == null ? BigDecimal.ZERO : price(previous, provider);
                if (previous == null || old.signum() == 0 || (price.signum() > 0 && price.compareTo(old) < 0)) {
                    grouped.put(key, pkg);
                }
            }
            var slim = provider.toBuilder().packages(List.of()).serviceCount(grouped.size()).build();
            providers.add(slim);
            for (var pkg : grouped.values()) {
                services.add(slim.toBuilder().packages(List.of(pkg)).build());
            }
        }
        long calculatedWeight = Math.max(1L, providers.size() + services.size() * 3L);
        if (calculatedWeight > 100_000) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Vui lòng thu hẹp phạm vi tìm kiếm");
        }
        var snapshot = new Snapshot(owner, request.getLatitude(), request.getLongitude(),
                List.copyOf(providers), List.copyOf(services), (int) calculatedWeight);
        String id = UUID.randomUUID().toString();
        var p = buildPage(snapshot, "providers", 0);
        var s = buildPage(snapshot, "services", 0);
        sessions.put(id, snapshot);
        log.info("Map paged search: providers={}, services={}, elapsedMs={}", providers.size(), services.size(),
                (System.nanoTime() - started) / 1_000_000);
        return new InitialResult(id, providers.size(), services.size(), snapshot.providers, p, s);
    }

    public ResultPage page(String id, Long owner, String type, int page) {
        if (page < 0 || !("providers".equals(type) || "services".equals(type))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trang hoặc loại kết quả không hợp lệ");
        }
        return buildPage(requireSnapshot(id, owner), type, page);
    }

    public MapProviderSearchResponseDTO provider(String id, Long owner, Long providerId) {
        var snapshot = requireSnapshot(id, owner);
        synchronized (snapshot) {
            var row = snapshot.providers.stream()
                    .filter(p -> Objects.equals(p.getProviderId(), providerId)).findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp trong phiên"));
            var copy = copyRow(row);
            enrichDistances(snapshot, List.of(copy));
            return copy;
        }
    }

    private Snapshot requireSnapshot(String id, Long owner) {
        var snapshot = sessions.getIfPresent(id);
        if (snapshot == null || !Objects.equals(owner, snapshot.owner)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Phiên tìm kiếm đã hết hạn. Vui lòng tìm lại.");
        }
        return snapshot;
    }

    private ResultPage buildPage(Snapshot snapshot, String type, int page) {
        synchronized (snapshot) {
            String key = type + ":" + page;
            var cached = snapshot.pages.get(key);
            if (cached != null) return cached;
            var source = "providers".equals(type) ? snapshot.providers : snapshot.services;
            long offset = (long) page * SIZE;
            if (offset >= source.size()) return new ResultPage(List.of(), page, SIZE, source.size(), false);
            int from = (int) offset, to = Math.min(from + SIZE, source.size());
            var content = source.subList(from, to).stream().map(this::copyRow).toList();
            long started = System.nanoTime();
            int routeCount = enrichDistances(snapshot, content);
            long routeDone = System.nanoTime();
            if ("services".equals(type)) searchService.enrichPageBookingCounts(content);
            var result = new ResultPage(content, page, SIZE, source.size(), to < source.size());
            snapshot.pages.put(key, result);
            log.info("Map page: type={}, page={}, returned={}, routeProviders={}, routeMs={}, bookingMs={}",
                    type, page, content.size(), routeCount, (routeDone - started) / 1_000_000,
                    (System.nanoTime() - routeDone) / 1_000_000);
            return result;
        }
    }

    // Deduplicate distance requests within a page and across tabs/pages.
    private int enrichDistances(Snapshot snapshot, List<MapProviderSearchResponseDTO> content) {
        Map<Long, MapProviderSearchResponseDTO> missing = new LinkedHashMap<>();
        for (var row : content) {
            if (!snapshot.distances.containsKey(row.getProviderId())) missing.putIfAbsent(row.getProviderId(), row);
        }
        if (!missing.isEmpty()) {
            searchService.enrichPageDistances(new ArrayList<>(missing.values()), snapshot.lat, snapshot.lon);
            missing.forEach((id, row) -> snapshot.distances.put(id, row.getRouteDistanceKm()));
        }
        content.forEach(row -> row.setRouteDistanceKm(snapshot.distances.get(row.getProviderId())));
        return missing.size();
    }

    private MapProviderSearchResponseDTO copyRow(MapProviderSearchResponseDTO row) {
        return row.toBuilder().packages(row.getPackages().stream().map(pkg -> {
            var copy = new MapPackageSearchDTO();
            copy.setPackageId(pkg.getPackageId()); copy.setServiceId(pkg.getServiceId());
            copy.setProviderId(pkg.getProviderId()); copy.setPackageName(pkg.getPackageName());
            copy.setServiceName(pkg.getServiceName()); copy.setServiceImageUrl(pkg.getServiceImageUrl());
            copy.setBasePrice(pkg.getBasePrice()); copy.setCategoryId(pkg.getCategoryId());
            copy.setBookingCount(pkg.getBookingCount());
            return copy;
        }).toList()).build();
    }

    private static BigDecimal price(MapPackageSearchDTO pkg, MapProviderSearchResponseDTO provider) {
        return pkg.getBasePrice() != null ? pkg.getBasePrice() : BigDecimal.valueOf(Objects.requireNonNullElse(provider.getMinPrice(), 0L));
    }
    private static boolean valid(Double n, double min, double max) {
        return n != null && Double.isFinite(n) && n >= min && n <= max;
    }
}
