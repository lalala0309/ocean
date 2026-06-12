package com.search_service.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceClient;
import com.search_service.dto.SearchRequestDTO;
import com.search_service.dto.SearchResultDTO;
import com.search_service.dto.external.ProviderProfileResponseDTO;
import com.search_service.dto.external.ServiceCategoryProviderDTO;
import com.search_service.dto.external.ServiceResponseDTO;
import com.search_service.entity.PopularSearch;
import com.search_service.entity.SearchHistory;
import com.search_service.entity.SearchHistoryFilter;
import com.search_service.repository.PopularSearchRepository;
import com.search_service.repository.SearchHistoryFilterRepository;
import com.search_service.repository.SearchHistoryRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class SearchService {

    private final ServiceClient serviceClient;
    private final ProviderClient providerClient;
    private final SearchHistoryRepository searchHistoryRepository;
    private final SearchHistoryFilterRepository searchHistoryFilterRepository;
    private final PopularSearchRepository popularSearchRepository;

    /**
     * Luồng search chính theo tài liệu:
     * 1. Nếu có adminCategoryId → lấy providers theo category
     * 2. Lấy provider categories → lấy services theo category ids
     * 3. Nếu có keyword → filter thêm theo keyword
     * 4. Lấy thông tin providers → ghép SearchResultDTO
     * 5. Ghi search history async
     */
    public Page<SearchResultDTO> searchFull(SearchRequestDTO request, Long userId) {

        List<ServiceResponseDTO> services;
        Map<Long, ProviderProfileResponseDTO> providerMap;

        boolean hasKeyword = StringUtils.hasText(request.getKeyword());
        boolean hasCategory = request.getAdminCategoryId() != null;
        boolean hasProviders = request.getProviderIds() != null && !request.getProviderIds().isEmpty();

        // ── Bước 1: Xác định danh sách provider ──────────────────────────────
        List<Long> targetProviderIds = new ArrayList<>();

        if (hasCategory) {
            // Lấy providers thuộc admin category
            List<ProviderProfileResponseDTO> categoryProviders = providerClient
                    .getProvidersByCategory(request.getAdminCategoryId());
            targetProviderIds = categoryProviders.stream()
                    .map(ProviderProfileResponseDTO::getProfileId)
                    .collect(Collectors.toList());
        } else if (hasProviders) {
            targetProviderIds = request.getProviderIds();
        }

        // ── Bước 2 & 3: Lấy services ─────────────────────────────────────────
        if (!targetProviderIds.isEmpty()) {
            // Lấy provider categories → lấy services theo category ids
            List<ServiceCategoryProviderDTO> providerCategories = serviceClient
                    .getCategoriesByProviderIds(targetProviderIds);

            List<Long> categoryIds = providerCategories.stream()
                    .map(ServiceCategoryProviderDTO::getCategoryId)
                    .distinct()
                    .collect(Collectors.toList());

            services = serviceClient.getServicesByCategoryIds(categoryIds);

            // Filter thêm bằng keyword nếu có
            if (hasKeyword) {
                String key = request.getKeyword().toLowerCase();
                services = services.stream()
                        .filter(s -> matchesKeyword(s, key))
                        .collect(Collectors.toList());
            }
        } else if (hasKeyword) {
            // Chỉ có keyword, không giới hạn category/provider
            services = serviceClient.searchServices(
                    new ServiceClient.SearchKeywordRequest(request.getKeyword(), null));
        } else {
            // Không có bộ lọc nào → trả rỗng tránh load toàn bộ DB
            services = Collections.emptyList();
        }

        // ── Bước 4: Build categoryId -> providerId ───────────────────────────
        Map<Long, Long> categoryIdToProviderId = buildCategoryToProviderMap(targetProviderIds, services);

        // Lấy danh sách provider cần thiết
        Set<Long> providerIdsNeeded = services.stream()
                .map(ServiceResponseDTO::getProviderId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        // Load provider profiles
        if (!providerIdsNeeded.isEmpty()) {
            List<ProviderProfileResponseDTO> providerList = providerClient.getProvidersByIds(
                    new ArrayList<>(providerIdsNeeded));

            providerMap = providerList.stream()
                    .collect(Collectors.toMap(
                            ProviderProfileResponseDTO::getProfileId,
                            Function.identity()));
        } else {
            providerMap = Collections.emptyMap();
        }

        // ── Bước 5: Ghép SearchResultDTO ─────────────────────────────────────
        List<SearchResultDTO> results = services.stream()
                .map(service -> buildResult(service, providerMap))
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        // ── Ghi lịch sử tìm kiếm async ───────────────────────────────────────
        saveSearchHistoryAsync(request, userId, results.size());

        // ── Phân trang phía service ───────────────────────────────────────────
        int page = request.getPage();
        int size = request.getSize();
        int total = results.size();
        int fromIdx = Math.min(page * size, total);
        int toIdx = Math.min(fromIdx + size, total);

        return new PageImpl<>(
                results.subList(fromIdx, toIdx),
                PageRequest.of(page, size),
                total);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private boolean matchesKeyword(ServiceResponseDTO s, String key) {
        return (s.getName() != null && s.getName().toLowerCase().contains(key))
                || (s.getShortDescription() != null && s.getShortDescription().toLowerCase().contains(key))
                || (s.getDescription() != null && s.getDescription().toLowerCase().contains(key));
    }

    /**
     * Ghép service với provider dựa vào categoryId.
     * service.categoryId là provider category → tìm providerId tương ứng.
     */
    private SearchResultDTO buildResult(
            ServiceResponseDTO service,
            Map<Long, ProviderProfileResponseDTO> providerMap) {

        ProviderProfileResponseDTO provider = providerMap.get(service.getProviderId());

        return SearchResultDTO.builder()
                .serviceId(service.getServiceId())
                .serviceName(service.getName())
                .shortDescription(service.getShortDescription())
                .thumbnail(service.getImageUrl())

                .providerId(provider != null ? provider.getProfileId() : null)
                .providerName(provider != null ? provider.getShopName() : null)
                .providerAvatar(provider != null ? provider.getAvatarUrl() : null)

                .adminCategoryName(service.getCategoryName())
                .ratingAvg(provider != null ? provider.getRatingAvg() : null)
                .ratingCount(provider != null ? provider.getRatingCount() : null)
                .build();
    }

    /**
     * Build map categoryId → providerId từ danh sách services.
     * Dùng provider categories đã fetch ở bước trước.
     */
    private Map<Long, Long> buildCategoryToProviderMap(
            List<Long> providerIds,
            List<ServiceResponseDTO> services) {

        if (providerIds.isEmpty())
            return Collections.emptyMap();

        try {
            List<ServiceCategoryProviderDTO> cats = serviceClient.getCategoriesByProviderIds(providerIds);
            return cats.stream()
                    .collect(Collectors.toMap(
                            ServiceCategoryProviderDTO::getCategoryId,
                            ServiceCategoryProviderDTO::getProviderId,
                            (a, b) -> a)); // giữ giá trị đầu nếu trùng key
        } catch (Exception e) {
            log.warn("Không thể build categoryToProviderMap: {}", e.getMessage());
            return Collections.emptyMap();
        }
    }

    private Long resolveProviderIdFromCategory(ServiceResponseDTO s, List<Long> providerIds) {
        // placeholder — providerId thật được giải quyết qua categoryToProviderMap
        return null;
    }

    // ── Ghi lịch sử async ────────────────────────────────────────────────────

    @Async
    public void saveSearchHistoryAsync(SearchRequestDTO request, Long userId, int resultCount) {
        try {
            // 1. Lưu search_histories
            SearchHistory history = new SearchHistory();
            history.setUserId(userId);
            history.setKeyword(request.getKeyword());
            history.setRadiusKm(request.getRadiusKm());
            history.setCategory(request.getAdminCategoryId() != null
                    ? request.getAdminCategoryId().toString()
                    : null);
            history.setResultCount(resultCount);
            history.setSearchedAt(LocalDateTime.now());
            history = searchHistoryRepository.save(history);

            // 2. Lưu search_history_filters nếu có
            List<SearchHistoryFilter> filters = new ArrayList<>();
            if (StringUtils.hasText(request.getPriceRange())) {
                SearchHistoryFilter f = new SearchHistoryFilter();
                f.setSearchId(history.getHistoryId());
                f.setFilterKey("priceRange");
                f.setFilterValue(request.getPriceRange());
                filters.add(f);
            }
            if (request.getRadiusKm() != null) {
                SearchHistoryFilter f = new SearchHistoryFilter();
                f.setSearchId(history.getHistoryId());
                f.setFilterKey("radiusKm");
                f.setFilterValue(request.getRadiusKm().toString());
                filters.add(f);
            }
            if (!filters.isEmpty()) {
                searchHistoryFilterRepository.saveAll(filters);
            }

            // 3. Cập nhật popular_search
            if (StringUtils.hasText(request.getKeyword())) {
                updatePopularSearch(request.getKeyword(),
                        request.getAdminCategoryId() != null
                                ? request.getAdminCategoryId().toString()
                                : "general");
            }
        } catch (Exception e) {
            log.error("Lỗi khi lưu search history: {}", e.getMessage());
        }
    }

    private void updatePopularSearch(String keyword, String category) {
        LocalDate today = LocalDate.now();
        Optional<PopularSearch> existing = popularSearchRepository
                .findByKeywordIgnoreCaseAndCategoryAndDateRecorded(keyword, category, today);

        if (existing.isPresent()) {
            popularSearchRepository.incrementCount(existing.get().getPopularSearchId());
        } else {
            PopularSearch ps = new PopularSearch();
            ps.setKeyword(keyword);
            ps.setCategory(category);
            ps.setSearchCount(1);
            ps.setDateRecorded(today);
            ps.setUpdatedAt(LocalDateTime.now());
            popularSearchRepository.save(ps);
        }
    }
}
