package com.search_service.service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.text.Normalizer;
import java.util.Arrays;
import java.util.Locale;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

import com.search_service.client.AuthClient;
import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceSearchClient;
import com.search_service.dto.AuthLocationDTO;
import com.search_service.dto.MapPackageSearchDTO;
import com.search_service.dto.MapProviderSearchRequestDTO;
import com.search_service.dto.MapProviderSearchResponseDTO;
import com.search_service.dto.ProviderMapInfoDTO;
import com.search_service.client.ServiceClient;
import com.search_service.dto.external.ServiceBookingCountDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class MapProviderSearchService {

        private static final Pattern DIACRITICS_PATTERN =
        Pattern.compile("\\p{M}+");

        private static final Pattern NON_ALPHANUMERIC_PATTERN =
        Pattern.compile("[^\\p{L}\\p{N}]+");

        private static final Pattern WHITESPACE_PATTERN =
        Pattern.compile("\\s+");

        private final ServiceSearchClient serviceSearchClient;
        private final ServiceClient serviceClient;
        private final ProviderClient providerClient;
        private final AuthClient authClient;
        private final MapRouteDistanceEnricher mapRouteDistanceEnricher;

    public List<MapProviderSearchResponseDTO> search(MapProviderSearchRequestDTO request) {
        List<MapProviderSearchResponseDTO> results = searchCandidates(request);
        enrichPage(results, request.getLatitude(), request.getLongitude());
        return results;
    }

    // Lọc và xếp hạng trước, chưa gọi dịch vụ lượt đặt hoặc khoảng cách.
    public List<MapProviderSearchResponseDTO> searchCandidates(MapProviderSearchRequestDTO request) {
        long startedAt = System.nanoTime();
        validateRequest(request);

        Double radiusKm = request.getRadiusKm() == null ? 5.0 : request.getRadiusKm();


        String keyword = request.getKeyword();

        if (keyword != null) {
        keyword = keyword.trim();

        if (keyword.isEmpty()) {
                keyword = null;
        }
        }

        List<MapPackageSearchDTO> packages =
                serviceSearchClient.findPackagesForMapSearch(
                        request.getServiceCategoryId(),
                        request.getMinPrice(),
                        request.getMaxPrice(),
                        keyword
                );

        long packageDone = System.nanoTime();
        if (packages == null || packages.isEmpty()) {
            return List.of();
        }

        Map<Long, Long> providerMinPriceMap = packages.stream()
                .filter(item -> item.getProviderId() != null)
                .collect(Collectors.groupingBy(
                        MapPackageSearchDTO::getProviderId,
                        LinkedHashMap::new,
                        Collectors.collectingAndThen(
                                Collectors.minBy(
                                        Comparator.comparing(MapPackageSearchDTO::getBasePrice)
                                ),
                                optional -> optional
                                        .map(MapPackageSearchDTO::getBasePrice)
                                        .map(BigDecimal::longValue)
                                        .orElse(0L)
                        )
                ));

        if (providerMinPriceMap.isEmpty()) {
            return List.of();
        }

        List<Long> profileIds = providerMinPriceMap.keySet().stream().toList();

        Map<Long, List<MapPackageSearchDTO>> packageMap = packages.stream()
                .filter(item -> item.getProviderId() != null)
                .collect(Collectors.groupingBy(MapPackageSearchDTO::getProviderId));

        List<ProviderMapInfoDTO> providers = providerClient.getProviderMapInfo(profileIds);

        long providerDone = System.nanoTime();
        if (providers == null || providers.isEmpty()) {
            return List.of();
        }

        // =====================================================
        // CHỈ LẤY VỊ TRÍ AUTH CHO PROVIDER THỰC SỰ CẦN
        // =====================================================

        List<Long> authIds =
                providers.stream()

                        .filter(provider ->
                                provider != null
                        )

                        .filter(provider -> {

                        boolean isOrganization =
                                "ORGANIZATION".equalsIgnoreCase(
                                        provider.getProviderType()
                                );

                        // Provider cá nhân luôn lấy tọa độ từ AUTH.
                        if (!isOrganization) {

                                return true;
                        }

                        // Provider tổ chức chỉ cần AUTH
                        // nếu chưa có đầy đủ tọa độ cửa hàng.

                        return provider.getLongitude() == null

                                || provider.getLatitude() == null;
                        })

                        .map(
                                ProviderMapInfoDTO::getUserId
                        )

                        .filter(id -> id != null)

                        .distinct()

                        .toList();

        List<AuthLocationDTO> authLocations = authIds.isEmpty()
                ? List.of()
                : authClient.getLocationsByAuthIds(authIds);

        long authDone = System.nanoTime();
        Map<Long, AuthLocationDTO> authLocationMap = authLocations == null
                ? Map.of()
                : authLocations.stream()
                        .filter(item -> item.getAuthId() != null)
                        .collect(Collectors.toMap(
                                AuthLocationDTO::getAuthId,
                                item -> item,
                                (oldValue, newValue) -> oldValue
                        ));


        List<MapProviderSearchResponseDTO> results =
                providers.stream()
                        .map(provider -> buildProviderResult(
                                provider,
                                request,
                                radiusKm,
                                authLocationMap,
                                providerMinPriceMap,
                                packageMap
                        ))
                        .filter(item -> item != null)
                        .filter(item -> {
                            if (request.getMinRating() == null) {
                                return true;
                            }

                            if (item.getRatingAvg() == null) {
                                return false;
                            }

                            return item.getRatingAvg()
                                    >= request.getMinRating();
                        })
                        .sorted(resolveComparator(
                                request.getSort(),
                                keyword,
                                packageMap
                        ))
                        .limit(resolveLimit(request.getLimit()))
                        .toList();

        log.info("Map candidates: packages={}, providers={}, matched={}, packagesMs={}, providersMs={}, authMs={}, filterMs={}",
                packages.size(), providers.size(), results.size(),
                (packageDone - startedAt) / 1_000_000,
                (providerDone - packageDone) / 1_000_000,
                (authDone - providerDone) / 1_000_000,
                (System.nanoTime() - authDone) / 1_000_000);
        return results;
    }

    public void enrichPage(List<MapProviderSearchResponseDTO> results, Double latitude, Double longitude) {
        enrichBookingCounts(results);
        mapRouteDistanceEnricher.enrich(results, latitude, longitude);
    }

    public void enrichPageBookingCounts(List<MapProviderSearchResponseDTO> results) {
        enrichBookingCounts(results);
    }

    public void enrichPageDistances(List<MapProviderSearchResponseDTO> results, Double latitude, Double longitude) {
        mapRouteDistanceEnricher.enrich(results, latitude, longitude);
    }

    private MapProviderSearchResponseDTO buildProviderResult(
            ProviderMapInfoDTO provider,
            MapProviderSearchRequestDTO request,
            Double radiusKm,
            Map<Long, AuthLocationDTO> authLocationMap,
            Map<Long, Long> providerMinPriceMap,
            Map<Long, List<MapPackageSearchDTO>> packageMap
    ) {
        Double providerLongitude = null;
        Double providerLatitude = null;

        AuthLocationDTO authLocation = authLocationMap.get(provider.getUserId());

        if ("ORGANIZATION".equalsIgnoreCase(provider.getProviderType())) {
            if (provider.getLongitude() != null && provider.getLatitude() != null) {
                providerLongitude = provider.getLongitude();
                providerLatitude = provider.getLatitude();
            } else if (authLocation != null) {
                providerLongitude = authLocation.getLongitude();
                providerLatitude = authLocation.getLatitude();
            }
        } else {
            if (authLocation != null) {
                providerLongitude = authLocation.getLongitude();
                providerLatitude = authLocation.getLatitude();
            }
        }

        boolean hasCustomerLocation =
                request.getLatitude() != null && request.getLongitude() != null;

        Double distanceKm = null;

        if (hasCustomerLocation) {
            if (providerLongitude == null || providerLatitude == null) {
                return null;
            }

            double calculatedDistance = calculateDistanceKm(
                    request.getLatitude(),
                    request.getLongitude(),
                    providerLatitude,
                    providerLongitude
            );

            if (calculatedDistance > radiusKm) {
                return null;
            }

            distanceKm = round(calculatedDistance);
        }

        return MapProviderSearchResponseDTO.builder()
                .providerId(provider.getProfileId())
                .userId(provider.getUserId())
                .providerType(provider.getProviderType())
                .shopName(provider.getShopName())
                .avatarUrl(provider.getAvatarUrl())
                .longitude(providerLongitude)
                .latitude(providerLatitude)
                .distanceKm(distanceKm)
                .minPrice(providerMinPriceMap.get(provider.getProfileId()))
                .ratingAvg(provider.getRatingAvg())
                .ratingCount(provider.getRatingCount())
                .isOpen(Boolean.TRUE.equals(
                        provider.getIsOpen())
                )
                .packages(packageMap.getOrDefault(provider.getProfileId(), List.of()))
                .build();
    }

    private void validateRequest(MapProviderSearchRequestDTO request) {
        if (request.getRadiusKm() == null || request.getRadiusKm() <= 0) {
            request.setRadiusKm(5.0);
        }
    }

    
        private String normalizeSearchText(String value) {

        if (value == null) {
                return "";
        }

        String text = Normalizer.normalize(
                value,
                Normalizer.Form.NFD
        );

        text = DIACRITICS_PATTERN
                .matcher(text)
                .replaceAll("");

        text = text
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT);

        text = NON_ALPHANUMERIC_PATTERN
                .matcher(text)
                .replaceAll(" ")
                .trim();

        return WHITESPACE_PATTERN
                .matcher(text)
                .replaceAll(" ");
        }



        private boolean containsAllWords(
                String text,
                String keyword
        ) {

        if (text.isBlank() || keyword.isBlank()) {
                return false;
        }

        List<String> words = Arrays.stream(
                        keyword.split(" ")
                )
                .filter(word -> !word.isBlank())
                .distinct()
                .toList();

        Set<String> textWords = new HashSet<>(
                Arrays.asList(text.split(" "))
        );

        return textWords.containsAll(words);
        }


        private int calculateTextScore(
                String value,
                String keyword,
                int exactScore,
                int phraseScore,
                int allWordsScore
        ) {
        String text = normalizeSearchText(value);

        if (text.isBlank() || keyword.isBlank()) {
                return 0;
        }

        if (text.equals(keyword)) {
                return exactScore;
        }

        if (text.contains(keyword)) {
                return phraseScore;
        }

        if (containsAllWords(text, keyword)) {
                return allWordsScore;
        }

        return 0;
        }

        private int calculatePackageRelevance(
                MapPackageSearchDTO pkg,
                String normalizedKeyword
        ) {
        int serviceScore = calculateTextScore(
                pkg.getServiceName(),
                normalizedKeyword,
                100,
                85,
                65
        );

        int packageScore = calculateTextScore(
                pkg.getPackageName(),
                normalizedKeyword,
                90,
                75,
                55
        );

        return Math.max(serviceScore, packageScore);
        }

        private int calculateProviderRelevance(
                Long providerId,
                String normalizedKeyword,
                Map<Long, List<MapPackageSearchDTO>> packageMap
        ) {
        if (normalizedKeyword.isBlank()) {
                return 0;
        }

        return packageMap
                .getOrDefault(providerId, List.of())
                .stream()
                .mapToInt(pkg ->
                        calculatePackageRelevance(
                                pkg,
                                normalizedKeyword
                        )
                )
                .max()
                .orElse(0);
        }

    
        private Comparator<MapProviderSearchResponseDTO> resolveComparator(
                String sort,
                String keyword,
                Map<Long, List<MapPackageSearchDTO>> packageMap
        ) {
        String safeSort = sort == null
                ? "NEAREST"
                : sort.trim().toUpperCase(Locale.ROOT);

        Comparator<MapProviderSearchResponseDTO> distanceComparator =
                Comparator.comparing(
                        MapProviderSearchResponseDTO::getDistanceKm,
                        Comparator.nullsLast(
                                Comparator.naturalOrder()
                        )
                );

        Comparator<MapProviderSearchResponseDTO> ratingComparator =
                Comparator.comparing(
                        MapProviderSearchResponseDTO::getRatingAvg,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                ).thenComparing(
                        MapProviderSearchResponseDTO::getRatingCount,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                );

        Comparator<MapProviderSearchResponseDTO> priceAscending =
                Comparator.comparing(
                        MapProviderSearchResponseDTO::getMinPrice,
                        Comparator.nullsLast(
                                Comparator.naturalOrder()
                        )
                );

        Comparator<MapProviderSearchResponseDTO> priceDescending =
                Comparator.comparing(
                        MapProviderSearchResponseDTO::getMinPrice,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                );

        String normalizedKeyword = normalizeSearchText(keyword);

        Map<Long, Integer> relevanceScoreCache =
                new HashMap<>();

        Comparator<MapProviderSearchResponseDTO> bestMatchComparator =
                Comparator.comparingInt(
                        (MapProviderSearchResponseDTO provider) ->

                                relevanceScoreCache.computeIfAbsent(
                                        provider.getProviderId(),
                                        providerId ->
                                                calculateProviderRelevance(
                                                        providerId,
                                                        normalizedKeyword,
                                                        packageMap
                                                )
                                )
                )
                .reversed()
                .thenComparing(distanceComparator)
                .thenComparing(ratingComparator)
                .thenComparing(priceAscending);

        return switch (safeSort) {
                case "RATING_DESC", "RATING", "BEST_RATING" ->
                        ratingComparator.thenComparing(distanceComparator);

                case "PRICE_ASC", "CHEAPEST" ->
                        priceAscending.thenComparing(distanceComparator);

                case "PRICE_DESC" ->
                        priceDescending.thenComparing(distanceComparator);

                case "BEST_MATCH" ->
                        bestMatchComparator;

                case "NEAREST" ->
                        distanceComparator;

                default ->
                        distanceComparator;
        };
        }


    private long resolveLimit(Integer limit) {
        if (limit == null || limit <= 0) {
            return Long.MAX_VALUE;
        }

        return Math.min(limit, 50);
    }

    private double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int earthRadiusKm = 6371;

        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2)
                        + Math.cos(Math.toRadians(lat1))
                        * Math.cos(Math.toRadians(lat2))
                        * Math.sin(dLon / 2)
                        * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return earthRadiusKm * c;
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }


        private void enrichBookingCounts(
                List<MapProviderSearchResponseDTO> providers
        ) {

        if (providers == null || providers.isEmpty()) {
                return;
        }

        List<MapPackageSearchDTO> packages = providers.stream()
                .flatMap(provider ->
                        provider.getPackages().stream()
                )
                .toList();

        if (packages.isEmpty()) {
                return;
        }

        List<Long> serviceIds = packages.stream()
                .map(MapPackageSearchDTO::getServiceId)
                .filter(id -> id != null)
                .distinct()
                .toList();

        if (serviceIds.isEmpty()) {
                return;
        }

        List<ServiceBookingCountDTO> bookingCounts =
                serviceClient.getBookingCountsByServiceIds(
                        serviceIds
                );

        if (bookingCounts == null) {
                return;
        }

        Map<Long, Long> bookingCountMap =
                bookingCounts.stream()

                        .filter(item -> item != null)

                        .filter(item ->
                                item.serviceId() != null
                        )

                        .filter(item ->
                                item.bookingCount() != null
                        )

                        .collect(Collectors.toMap(
                                ServiceBookingCountDTO::serviceId,
                                ServiceBookingCountDTO::bookingCount,
                                (first, second) -> first
                        ));

        for (MapPackageSearchDTO pkg : packages) {

                Long bookingCount = bookingCountMap.get(
                        pkg.getServiceId()
                );

                pkg.setBookingCount(bookingCount);
        }
        }
}