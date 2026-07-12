package com.search_service.service;

import java.math.BigDecimal;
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
import com.search_service.dto.ProviderSearchItemDTO;
import com.search_service.dto.SearchRequestDTO;
import com.search_service.dto.SearchResultDTO;
import com.search_service.dto.ServiceMinPriceDTO;
import com.search_service.dto.external.ProviderProfileResponseDTO;
import com.search_service.dto.external.ServiceCategoryProviderDTO;
import com.search_service.dto.external.ServiceResponseDTO;
import com.search_service.entity.PopularSearch;
import com.search_service.dto.SearchRecommendationDTO;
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
        Map<Long, ProviderSearchItemDTO> providerSearchItemMap = Collections.emptyMap();

        boolean hasKeyword = StringUtils.hasText(request.getKeyword());
        boolean hasCategory = request.getAdminCategoryId() != null;
        boolean hasProviders = request.getProviderIds() != null
                && !request.getProviderIds().isEmpty();

        boolean hasLocation = StringUtils.hasText(request.getProvinceCode())
                || StringUtils.hasText(request.getCommuneCode());

        List<Long> targetProviderIds = new ArrayList<>();

        // 1. Lọc provider theo danh mục
        if (hasCategory) {
            List<ProviderProfileResponseDTO> categoryProviders = providerClient
                    .getProvidersByCategory(request.getAdminCategoryId());

            targetProviderIds = categoryProviders.stream()
                    .map(ProviderProfileResponseDTO::getProfileId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .collect(Collectors.toList());
        }

        // 2. Lọc provider theo providerIds từ request
        if (hasProviders) {
            List<Long> requestProviderIds = request.getProviderIds();

            if (targetProviderIds.isEmpty()) {
                targetProviderIds = new ArrayList<>(requestProviderIds);
            } else {
                targetProviderIds = targetProviderIds.stream()
                        .filter(requestProviderIds::contains)
                        .collect(Collectors.toList());
            }
        }

        // 3. Lọc provider theo địa chỉ
        if (hasLocation) {
            List<ProviderSearchItemDTO> locationProviders = providerClient.searchProvidersByLocation(
                    request.getProvinceCode(),
                    request.getCommuneCode());

            List<Long> locationProviderIds = locationProviders.stream()
                    .map(ProviderSearchItemDTO::getProfileId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .toList();

            if (targetProviderIds.isEmpty()) {
                targetProviderIds = new ArrayList<>(locationProviderIds);
            } else {
                targetProviderIds = targetProviderIds.stream()
                        .filter(locationProviderIds::contains)
                        .collect(Collectors.toList());
            }
        }

        // 4. Lấy services
        if (!targetProviderIds.isEmpty()) {
            List<ServiceCategoryProviderDTO> providerCategories = serviceClient
                    .getCategoriesByProviderIds(targetProviderIds);

            List<Long> categoryIds = providerCategories.stream()
                    .map(ServiceCategoryProviderDTO::getCategoryId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .collect(Collectors.toList());

            if (categoryIds.isEmpty()) {
                services = Collections.emptyList();
            } else {
                services = serviceClient.getServicesByCategoryIds(categoryIds);
            }

            if (hasKeyword) {
                String key = request.getKeyword().toLowerCase();
                services = services.stream()
                        .filter(s -> matchesKeyword(s, key))
                        .collect(Collectors.toList());
            }

        } else if (hasKeyword && !hasLocation && !hasCategory && !hasProviders) {
            services = serviceClient.searchServices(
                    new ServiceClient.SearchKeywordRequest(
                            request.getKeyword(),
                            null));
        } else {
            services = Collections.emptyList();
        }

        // 5. Lấy provider info
        Set<Long> providerIdsNeeded = services.stream()
                .map(ServiceResponseDTO::getProviderId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        if (!providerIdsNeeded.isEmpty()) {
            List<Long> providerIdList = new ArrayList<>(providerIdsNeeded);

            List<ProviderProfileResponseDTO> providerList = providerClient.getProvidersByIds(providerIdList);

            providerMap = providerList.stream()
                    .collect(Collectors.toMap(
                            ProviderProfileResponseDTO::getProfileId,
                            Function.identity(),
                            (a, b) -> a));

            List<ProviderSearchItemDTO> providerSearchItems = providerClient
                    .getProviderSearchItemsByIds(providerIdList);

            providerSearchItemMap = providerSearchItems.stream()
                    .collect(Collectors.toMap(
                            ProviderSearchItemDTO::getProfileId,
                            Function.identity(),
                            (a, b) -> a));

        } else {
            providerMap = Collections.emptyMap();
            providerSearchItemMap = Collections.emptyMap();
        }

        // 6. Lấy giá gói thấp nhất
        List<Long> serviceIds = services.stream()
                .map(ServiceResponseDTO::getServiceId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, BigDecimal> minPriceMap = serviceIds.isEmpty()
                ? Collections.emptyMap()
                : serviceClient.getMinPriceByServiceIds(serviceIds)
                        .stream()
                        .collect(Collectors.toMap(
                                ServiceMinPriceDTO::getServiceId,
                                ServiceMinPriceDTO::getMinPrice,
                                (a, b) -> a));

        // 7. Build result
        final Map<Long, ProviderProfileResponseDTO> finalProviderMap = providerMap;
        final Map<Long, BigDecimal> finalMinPriceMap = minPriceMap;
        final Map<Long, ProviderSearchItemDTO> finalProviderSearchItemMap = providerSearchItemMap;
        List<SearchResultDTO> results = services.stream()
            .filter(service -> service.getProviderId() != null
                    && finalProviderMap.containsKey(service.getProviderId()))
            .map(service -> buildResult(
                    service,
                    finalProviderMap,
                    finalMinPriceMap,
                    finalProviderSearchItemMap))
            .filter(Objects::nonNull)
            .collect(Collectors.toList());
        saveSearchHistoryAsync(request, userId, results.size());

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

    /**
     * Lấy lịch sử tìm kiếm phục vụ Personalized Recommendation.
     */
    public List<SearchRecommendationDTO>
            getSearchHistoryForRecommendation(Long userId) {

        return searchHistoryRepository
                .findByUserIdOrderBySearchedAtDesc(userId)
                .stream()
                .filter(history ->
                        StringUtils.hasText(history.getKeyword()))
                .map(history ->
                        SearchRecommendationDTO.builder()
                                .keyword(history.getKeyword())
                                .build()
                )
                .toList();
    }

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
            Map<Long, ProviderProfileResponseDTO> providerMap,
            Map<Long, BigDecimal> minPriceMap,
            Map<Long, ProviderSearchItemDTO> providerSearchItemMap) {
        ProviderProfileResponseDTO provider = providerMap.get(service.getProviderId());

        ProviderSearchItemDTO providerSearch = providerSearchItemMap.get(service.getProviderId());

        return SearchResultDTO.builder()
                .serviceId(service.getServiceId())
                .serviceName(service.getName())
                .shortDescription(service.getShortDescription())
                .thumbnail(service.getImageUrl())

                .providerId(provider != null ? provider.getProfileId() : service.getProviderId())
                .providerName(provider != null ? provider.getShopName() : null)
                .providerAvatar(provider != null ? provider.getAvatarUrl() : null)
                .providerAccountStatus(provider != null ? provider.getAccountStatus() : null)

                .adminCategoryId(service.getCategoryId())
                .adminCategoryName(service.getCategoryName())

                .ratingAvg(provider != null ? provider.getRatingAvg() : null)
                .ratingCount(provider != null ? provider.getRatingCount() : null)

                .minPrice(minPriceMap.get(service.getServiceId()))

                .provinceCode(providerSearch != null ? providerSearch.getProvinceCode() : null)
                .communeCode(providerSearch != null ? providerSearch.getCommuneCode() : null)
                .province(providerSearch != null ? providerSearch.getProvinceCode() : null)
                .ward(providerSearch != null ? providerSearch.getCommuneCode() : null)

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
