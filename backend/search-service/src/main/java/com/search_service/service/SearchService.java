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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.search_service.client.ProviderClient;
import com.search_service.client.RecommendationClient;
import com.search_service.client.ServiceClient;
import com.search_service.dto.InteractionSignalRequestDTO;
import com.search_service.dto.ProviderSearchItemDTO;
import com.search_service.dto.SearchHistoryResponseDTO;
import com.search_service.dto.SearchRecommendationDTO;
import com.search_service.dto.SearchRequestDTO;
import com.search_service.dto.SearchResultDTO;
import com.search_service.dto.ServiceMinPriceDTO;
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
    private final RecommendationClient recommendationClient;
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

            List<ServiceCategoryProviderDTO> providerCategories = serviceClient.getCategoriesByProviderIds(
                    targetProviderIds);

            List<Long> categoryIds = providerCategories.stream()
                    .map(ServiceCategoryProviderDTO::getCategoryId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .collect(Collectors.toList());

            if (categoryIds.isEmpty()) {
                services = Collections.emptyList();
            } else {
                services = serviceClient.getServicesByCategoryIds(
                        categoryIds);
            }

            if (hasKeyword) {
                String key = request.getKeyword()
                        .trim()
                        .toLowerCase();

                services = services.stream()
                        .filter(service -> matchesKeyword(service, key))
                        .collect(Collectors.toList());
            }

        } else if (hasLocation || hasCategory || hasProviders) {

            /*
             * Có filter nhưng không tìm thấy provider phù hợp.
             */
            services = Collections.emptyList();

        } else {

            /*
             * Không có filter provider/location/category.
             * Gọi service-service để lấy theo keyword
             * hoặc lấy toàn bộ nếu keyword null.
             */
            services = serviceClient.searchServices(
                    new ServiceClient.SearchKeywordRequest(
                            hasKeyword
                                    ? request.getKeyword()
                                    : null,
                            null));
        }

        services = services.stream()
                .filter(service -> Boolean.TRUE.equals(
                        service.getIsActive()))
                .collect(Collectors.toList());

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
                .filter(service -> service.getProviderId() != null)

                .map(service -> buildResult(
                        service,
                        finalProviderMap,
                        finalMinPriceMap,
                        finalProviderSearchItemMap))

                .filter(Objects::nonNull)
                .collect(Collectors.toList());
        boolean shouldSaveHistory = userId != null
                && request.getPage() == 0
                && (StringUtils.hasText(request.getKeyword())
                        || request.getAdminCategoryId() != null
                        || StringUtils.hasText(request.getProvinceCode())
                        || StringUtils.hasText(request.getCommuneCode())
                        || StringUtils.hasText(request.getPriceRange()));

        log.info(
                "CHECK SAVE HISTORY: userId={}, page={}, keyword={}, categoryId={}, province={}, commune={}, shouldSave={}",
                userId, request.getPage(), request.getKeyword(), request.getAdminCategoryId(),
                request.getProvinceCode(), request.getCommuneCode(), shouldSaveHistory);
        if (shouldSaveHistory) {
            saveSearchHistory(
                    request,
                    userId,
                    results.size());

            sendSearchInteraction();
        }

        int page = request.getPage();
        int size = request.getSize();
        int total = results.size();
        int fromIdx = Math.min(page * size, total);
        int toIdx = Math.min(fromIdx + size, total);

        return new PageImpl<>(results.subList(fromIdx, toIdx), PageRequest.of(page, size), total);
    }
    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Lấy lịch sử tìm kiếm phục vụ Personalized Recommendation.
     */
    public List<SearchRecommendationDTO> getSearchHistoryForRecommendation(Long userId) {

        return searchHistoryRepository
                .findByUserIdOrderBySearchedAtDesc(userId)
                .stream()
                .filter(history -> StringUtils.hasText(history.getKeyword()))
                .map(history -> SearchRecommendationDTO.builder()
                        .keyword(history.getKeyword())
                        .build())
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

                /*
                 * Thông tin dịch vụ.
                 */
                .serviceId(service.getServiceId())
                .serviceName(service.getName())
                .shortDescription(service.getShortDescription())
                .thumbnail(service.getImageUrl())

                /*
                 * Thông tin provider.
                 */
                .providerId(
                        provider != null
                                ? provider.getProfileId()
                                : service.getProviderId())

                .providerName(
                        provider != null
                                ? provider.getShopName()
                                : null)

                .providerAvatar(
                        provider != null
                                ? provider.getAvatarUrl()
                                : null)

                .providerAccountStatus(
                        provider != null
                                ? provider.getAccountStatus()
                                : null)
                
                .currentOpen(
                        providerSearch != null
                                ? providerSearch.getCurrentOpen()
                                : null)

                /*
                 * Danh mục.
                 */
                .adminCategoryId(service.getCategoryId())
                .adminCategoryName(service.getCategoryName())

                /*
                 * Thống kê phải lấy từ service,
                 * không lấy từ provider.
                 */
                .bookingCount(
                        service.getBookingCount() != null
                                ? service.getBookingCount()
                                : 0L)

                .ratingCount(
                        service.getRatingCount() != null
                                ? service.getRatingCount()
                                : 0L)

                .ratingAvg(
                        service.getRatingAvg() != null
                                ? service.getRatingAvg()
                                : BigDecimal.ZERO)

                /*
                 * Giá thấp nhất của package.
                 */
                .minPrice(
                        service.getOriginalMinPrice() != null
                                ? service.getOriginalMinPrice()
                                : minPriceMap.get(
                                        service.getServiceId()))

                .hasDiscount(
                        Boolean.TRUE.equals(
                                service.getHasDiscount()))

                .discountScope(
                        service.getDiscountScope())

                .discountType(
                        service.getDiscountType())

                .discountValue(
                        service.getDiscountValue())

                .originalMinPrice(
                        service.getOriginalMinPrice() != null
                                ? service.getOriginalMinPrice()
                                : minPriceMap.get(
                                        service.getServiceId()))

                .discountedMinPrice(
                        service.getDiscountedMinPrice() != null
                                ? service.getDiscountedMinPrice()
                                : minPriceMap.get(
                                        service.getServiceId()))

                /*
                 * Khu vực của địa chỉ chính provider.
                 */
                .provinceCode(
                        providerSearch != null
                                ? providerSearch.getProvinceCode()
                                : null)

                .communeCode(
                        providerSearch != null
                                ? providerSearch.getCommuneCode()
                                : null)

                /*
                 * Hiện tại frontend tự đổi code thành tên.
                 * Không nên gán code vào province/ward.
                 */
                .province(null)
                .ward(null)

                .distanceKm(null)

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
    public void saveSearchHistory(
            SearchRequestDTO request,
            Long userId,
            int resultCount) {

        try {
            String keyword = StringUtils.hasText(request.getKeyword())
                    ? request.getKeyword().trim()
                    : null;
            String normalizedKeyword = normalizeKeyword(keyword);
            String category = request.getAdminCategoryId() != null
                    ? request.getAdminCategoryId().toString()
                    : null;
            String fingerprint = buildHistoryFingerprint(
                    normalizedKeyword,
                    category,
                    request.getProvinceCode(),
                    request.getCommuneCode(),
                    request.getPriceRange(),
                    request.getRadiusKm());

            if (shouldSkipDuplicateHistory(userId, fingerprint)) {
                log.info(
                        "Bỏ qua lưu lịch sử tìm kiếm trùng lặp. userId={}, keyword={}",
                        userId,
                        keyword);
                return;
            }

            SearchHistory history = new SearchHistory();

            history.setUserId(userId);
            history.setKeyword(keyword);
            history.setRadiusKm(request.getRadiusKm());
            history.setCategory(category);
            history.setResultCount(resultCount);
            history.setSearchedAt(LocalDateTime.now());

            history = searchHistoryRepository.saveAndFlush(history);

            List<SearchHistoryFilter> filters = new ArrayList<>();

            addFilter(
                    filters,
                    history.getHistoryId(),
                    "provinceCode",
                    request.getProvinceCode());

            addFilter(
                    filters,
                    history.getHistoryId(),
                    "communeCode",
                    request.getCommuneCode());

            addFilter(
                    filters,
                    history.getHistoryId(),
                    "priceRange",
                    request.getPriceRange());

            if (request.getRadiusKm() != null) {
                addFilter(
                        filters,
                        history.getHistoryId(),
                        "radiusKm",
                        request.getRadiusKm().toString());
            }

            if (!filters.isEmpty()) {
                searchHistoryFilterRepository.saveAll(filters);
            }

            if (StringUtils.hasText(keyword)) {
                updatePopularSearch(
                        keyword,
                        request.getAdminCategoryId() != null
                                ? request.getAdminCategoryId().toString()
                                : "general");
            }

            log.info(
                    "Đã lưu lịch sử search. historyId={}, userId={}, keyword={}",
                    history.getHistoryId(),
                    userId,
                    keyword);

        } catch (Exception e) {
            log.error(
                    "Lỗi khi lưu search history. userId={}, keyword={}",
                    userId,
                    request != null ? request.getKeyword() : null,
                    e);
        }
    }

    private boolean shouldSkipDuplicateHistory(Long userId, String fingerprint) {
        if (userId == null || !StringUtils.hasText(fingerprint)) {
            return false;
        }

        LocalDateTime cutoff = LocalDateTime.now().minusSeconds(20);

        return searchHistoryRepository
                .findTop20ByUserIdOrderBySearchedAtDesc(userId)
                .stream()
                .filter(history -> history.getSearchedAt() != null)
                .filter(history -> !history.getSearchedAt().isBefore(cutoff))
                .anyMatch(history -> Objects.equals(
                        buildHistoryFingerprint(
                                normalizeKeyword(history.getKeyword()),
                                history.getCategory(),
                                null,
                                null,
                                null,
                                history.getRadiusKm()),
                        fingerprint));
    }

    private String buildHistoryFingerprint(
            String keyword,
            String category,
            String provinceCode,
            String communeCode,
            String priceRange,
            BigDecimal radiusKm) {
        return String.join("|",
                normalizeKeyword(keyword),
                category == null ? "" : category,
                provinceCode == null ? "" : provinceCode,
                communeCode == null ? "" : communeCode,
                priceRange == null ? "" : priceRange,
                radiusKm == null ? "" : radiusKm.toPlainString());
    }

    private String normalizeKeyword(String value) {
        return StringUtils.hasText(value)
                ? value.trim().toLowerCase()
                : null;
    }

    private void addFilter(
            List<SearchHistoryFilter> filters,
            Long searchId,
            String key,
            String value) {

        if (!StringUtils.hasText(value)) {
            return;
        }

        SearchHistoryFilter filter = new SearchHistoryFilter();

        filter.setSearchId(searchId);
        filter.setFilterKey(key);
        filter.setFilterValue(value);

        filters.add(filter);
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

    public Page<SearchHistoryResponseDTO> getSearchHistory(
            Long userId,
            int page,
            int size) {

        if (userId == null) {
            return Page.empty(
                    PageRequest.of(
                            Math.max(page, 0),
                            Math.max(size, 1)));
        }

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(
                Math.max(size, 1),
                30);

        return searchHistoryRepository
                .findByUserIdOrderBySearchedAtDesc(
                        userId,
                        PageRequest.of(
                                safePage,
                                safeSize))
                .map(this::toHistoryResponse);
    }

    private SearchHistoryResponseDTO toHistoryResponse(
            SearchHistory history) {

        List<SearchHistoryFilter> filters = searchHistoryFilterRepository
                .findBySearchId(
                        history.getHistoryId());

        Map<String, String> filterMap = filters.stream()
                .collect(Collectors.toMap(
                        SearchHistoryFilter::getFilterKey,
                        SearchHistoryFilter::getFilterValue,
                        (first, second) -> second));

        Long adminCategoryId = null;

        if (StringUtils.hasText(history.getCategory())) {
            try {
                adminCategoryId = Long.valueOf(history.getCategory());
            } catch (NumberFormatException ignored) {
                adminCategoryId = null;
            }
        }

        return SearchHistoryResponseDTO.builder()
                .historyId(history.getHistoryId())
                .keyword(history.getKeyword())
                .adminCategoryId(adminCategoryId)
                .provinceCode(
                        filterMap.get("provinceCode"))
                .communeCode(
                        filterMap.get("communeCode"))
                .radiusKm(history.getRadiusKm())
                .priceRange(
                        filterMap.get("priceRange"))
                .resultCount(history.getResultCount())
                .searchedAt(history.getSearchedAt())
                .build();
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteSearchHistory(
            Long historyId,
            Long userId) {

        SearchHistory history = searchHistoryRepository
                .findByHistoryIdAndUserId(
                        historyId,
                        userId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy lịch sử tìm kiếm"));

        searchHistoryFilterRepository
                .deleteBySearchId(historyId);

        searchHistoryRepository.delete(history);
    }

    @Transactional
    public void clearSearchHistory(Long userId) {

        List<SearchHistory> histories = searchHistoryRepository
                .findByUserId(userId);

        for (SearchHistory history : histories) {
            searchHistoryFilterRepository
                    .deleteBySearchId(
                            history.getHistoryId());
        }

        searchHistoryRepository.deleteByUserId(userId);
    }

    private void sendSearchInteraction() {
        try {
            InteractionSignalRequestDTO request = InteractionSignalRequestDTO.builder()
                    .source("SEARCH")
                    .count(1)
                    .build();

            String response = recommendationClient.sendInteraction(request);

            log.info(
                    "Đã gửi SEARCH interaction sang Recommendation Service: {}",
                    response);

        } catch (Exception exception) {
            /*
             * Recommendation Service lỗi hoặc đang tắt
             * thì chức năng tìm kiếm vẫn hoạt động bình thường.
             */
            log.warn(
                    "Không gửi được SEARCH interaction: {}",
                    exception.getMessage());
        }
    }
}
