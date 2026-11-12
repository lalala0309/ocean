package com.search_service.service;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.Comparator;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import feign.FeignException;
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

        Map<Long, ProviderSearchItemDTO> providerSearchItemMap =
                Collections.emptyMap();

        boolean hasKeyword =
                StringUtils.hasText(request.getKeyword());

        boolean hasCategory =
                request.getAdminCategoryId() != null;

        boolean hasProviders =
                request.getProviderIds() != null
                && !request.getProviderIds().isEmpty();

        boolean hasLocation =
                StringUtils.hasText(request.getProvinceCode())
                || StringUtils.hasText(request.getCommuneCode());

        boolean hasProviderFilter =
                hasCategory || hasProviders || hasLocation;

        // null: chưa có điều kiện lọc provider.
        // Set rỗng: đã lọc nhưng không tìm thấy provider nào.
        Set<Long> targetProviderIds = null;

        // =====================================================
        // 1. LỌC THEO DANH MỤC
        // =====================================================

        if (hasCategory) {

        List<ProviderProfileResponseDTO> categoryProviders =
                providerClient.getProvidersByCategory(
                        request.getAdminCategoryId()
                );

        Set<Long> categoryProviderIds =
                categoryProviders.stream()
                        .map(ProviderProfileResponseDTO::getProfileId)
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());

        targetProviderIds = categoryProviderIds;
        }

        // =====================================================
        // 2. LỌC THEO PROVIDER IDS
        // =====================================================

        if (hasProviders) {

        Set<Long> requestedProviderIds =
                request.getProviderIds()
                        .stream()
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());

        if (targetProviderIds == null) {
                targetProviderIds = requestedProviderIds;
        } else {
                targetProviderIds.retainAll(requestedProviderIds);
        }
        }


        // =====================================================
        // 3. LỌC THEO KHU VỰC HOẠT ĐỘNG CỦA PROVIDER
        // =====================================================

        if (hasLocation) {

        String provinceCode =
                StringUtils.hasText(request.getProvinceCode())
                        ? request.getProvinceCode().trim()
                        : null;

        String communeCode =
                StringUtils.hasText(request.getCommuneCode())
                        ? request.getCommuneCode().trim()
                        : null;

        // Không chấp nhận phường/xã khi chưa chọn tỉnh.
        if (provinceCode == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Vui lòng chọn tỉnh/thành phố trước"
                );
        }

        List<Long> locationProviderIds;

        try {
                locationProviderIds =
                        providerClient.getProviderIdsByServiceArea(
                                provinceCode,
                                communeCode
                        );

        } catch (FeignException.BadRequest e) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Khu vực tìm kiếm không hợp lệ"
                );

        } catch (FeignException e) {

                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Không thể kiểm tra khu vực hoạt động của nhà cung cấp"
                );
        }

        Set<Long> allowedLocationProviderIds =
                locationProviderIds == null
                        ? new java.util.HashSet<>()
                        : locationProviderIds.stream()
                                .filter(Objects::nonNull)
                                .collect(Collectors.toSet());

        // Kết hợp điều kiện khu vực với các điều kiện
        // danh mục và providerIds đã được áp dụng trước đó.
        if (targetProviderIds == null) {

                targetProviderIds = allowedLocationProviderIds;

        } else {

                targetProviderIds.retainAll(
                        allowedLocationProviderIds
                );
        }
        }


        // =====================================================
        // 4. LẤY DANH SÁCH DỊCH VỤ
        // =====================================================

        if (hasProviderFilter) {

        if (targetProviderIds == null
                || targetProviderIds.isEmpty()) {

                services = Collections.emptyList();

        } else {

                // Chỉ lấy danh mục của provider đã lọc.
                List<ServiceCategoryProviderDTO> providerCategories =
                        serviceClient.getCategoriesByProviderIds(
                                new ArrayList<>(targetProviderIds)
                        );

                List<Long> categoryIds =
                        providerCategories.stream()
                                .map(ServiceCategoryProviderDTO::getCategoryId)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList();

                if (categoryIds.isEmpty()) {

                services = Collections.emptyList();

                } else {

                List<ServiceResponseDTO> candidateServices =
                        serviceClient.getServicesByCategoryIds(
                                categoryIds
                        );

                // QUAN TRỌNG:
                // Category có thể được nhiều provider sử dụng.
                // Phải kiểm tra lại providerId của từng service.
                Set<Long> allowedProviderIds = targetProviderIds;

                services = candidateServices.stream()
                        .filter(service ->
                                service.getProviderId() != null
                                && allowedProviderIds.contains(
                                        service.getProviderId()
                                )
                        )
                        .collect(Collectors.toList());

                }
        }

        } else {


                services = serviceClient.searchServices(
                        new ServiceClient.SearchKeywordRequest(
                                null,
                                null
                        )
                );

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
                if (hasKeyword) {
                results = results.stream()
                        .filter(result ->
                                matchesFullSearch(
                                        result,
                                        request.getKeyword()
                                )
                        )
                        .collect(Collectors.toList());
                }

        
        // =====================================================
        // 8. LỌC THEO GIÁ VÀ ƯU ĐÃI
        // =====================================================

        BigDecimal requestedMinPrice = request.getMinPrice();
        BigDecimal requestedMaxPrice = request.getMaxPrice();

        if ((requestedMinPrice != null
                && requestedMinPrice.signum() < 0)
                || (requestedMaxPrice != null
                && requestedMaxPrice.signum() < 0)
                || (requestedMinPrice != null
                && requestedMaxPrice != null
                && requestedMinPrice.compareTo(requestedMaxPrice) > 0)) {

        throw new org.springframework.web.server
                .ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST,
                        "Khoảng giá không hợp lệ"
                );
        }

        // Lọc theo giá thực tế sau giảm
        if (requestedMinPrice != null || requestedMaxPrice != null) {

        results = results.stream()
                .filter(result -> {

                        BigDecimal price = getEffectiveSearchPrice(result);

                        if (price == null) {
                        return false;
                        }

                        if (requestedMinPrice != null
                                && price.compareTo(requestedMinPrice) < 0) {
                        return false;
                        }

                        if (requestedMaxPrice != null
                                && price.compareTo(requestedMaxPrice) > 0) {
                        return false;
                        }

                        return true;
                })
                .collect(Collectors.toList());
        }

        // Chỉ lấy dịch vụ đang có ưu đãi
        if (Boolean.TRUE.equals(request.getHasDiscount())) {

        results = results.stream()
                .filter(result ->
                        Boolean.TRUE.equals(result.getHasDiscount())
                )
                .collect(Collectors.toList());
        }

        // =====================================================
        // 9. SẮP XẾP KẾT QUẢ
        // =====================================================

        String sortBy = request.getSortBy() == null
                ? "RELEVANCE"
                : request.getSortBy().trim().toUpperCase(Locale.ROOT);

        switch (sortBy) {

        case "POPULAR":
                results.sort(
                        Comparator.comparingLong(
                                (SearchResultDTO result) ->
                                        result.getBookingCount() != null
                                                ? result.getBookingCount()
                                                : 0L
                        ).reversed()
                );
                break;

        case "PRICE_ASC":
                results.sort((a, b) ->
                        compareSearchPrices(a, b, false)
                );
                break;

        case "PRICE_DESC":
                results.sort((a, b) ->
                        compareSearchPrices(a, b, true)
                );
                break;

        case "RELEVANCE":
                // Giữ nguyên thứ tự tìm kiếm hiện tại.
                break;

        default:
                throw new org.springframework.web.server
                        .ResponseStatusException(
                                org.springframework.http.HttpStatus.BAD_REQUEST,
                                "Kiểu sắp xếp không hợp lệ"
                        );
        }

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

    
        // =====================================================
        // GIÁ HIỂN THỊ DÙNG ĐỂ LỌC VÀ SẮP XẾP
        // =====================================================
        private BigDecimal getEffectiveSearchPrice(
                SearchResultDTO result) {

        if (Boolean.TRUE.equals(result.getHasDiscount())
                && result.getDiscountedMinPrice() != null) {

                return result.getDiscountedMinPrice();
        }

        if (result.getOriginalMinPrice() != null) {
                return result.getOriginalMinPrice();
        }

        return result.getMinPrice();
        }

        // =====================================================
        // SO SÁNH GIÁ
        // Dịch vụ chưa có giá luôn nằm cuối danh sách.
        // =====================================================
        private int compareSearchPrices(
                SearchResultDTO a,
                SearchResultDTO b,
                boolean descending) {

        BigDecimal priceA = getEffectiveSearchPrice(a);
        BigDecimal priceB = getEffectiveSearchPrice(b);

        if (priceA == null && priceB == null) {
                return 0;
        }

        if (priceA == null) {
                return 1;
        }

        if (priceB == null) {
                return -1;
        }

        return descending
                ? priceB.compareTo(priceA)
                : priceA.compareTo(priceB);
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


        private boolean shouldSkipDuplicateHistory(
                Long userId,
                String fingerprint) {

        if (userId == null
                || !StringUtils.hasText(fingerprint)) {
                return false;
        }

        LocalDateTime cutoff =
                LocalDateTime.now().minusSeconds(20);

        return searchHistoryRepository
                .findTop20ByUserIdOrderBySearchedAtDesc(userId)
                .stream()
                .filter(history ->
                        history.getSearchedAt() != null
                )
                .filter(history ->
                        !history.getSearchedAt()
                                .isBefore(cutoff)
                )
                .anyMatch(history -> {

                        List<SearchHistoryFilter> filters =
                                searchHistoryFilterRepository
                                        .findBySearchId(
                                                history.getHistoryId()
                                        );

                        Map<String, String> filterMap =
                                filters.stream()
                                        .collect(Collectors.toMap(
                                                SearchHistoryFilter::getFilterKey,
                                                SearchHistoryFilter::getFilterValue,
                                                (first, second) -> second
                                        ));

                        String savedFingerprint =
                                buildHistoryFingerprint(
                                        normalizeKeyword(
                                                history.getKeyword()
                                        ),
                                        history.getCategory(),
                                        filterMap.get("provinceCode"),
                                        filterMap.get("communeCode"),
                                        filterMap.get("priceRange"),
                                        history.getRadiusKm()
                                );

                        return Objects.equals(
                                savedFingerprint,
                                fingerprint
                        );
                });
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

    
public List<String> getSearchSuggestions(String keyword) {

    String normalized = normalizeSearchText(keyword);

    if (normalized.length() < 2) {
        return Collections.emptyList();
    }

    // Gợi ý là thao tác đọc:
    // không ghi lịch sử và không gửi interaction.
    List<ServiceResponseDTO> services =
            serviceClient.searchServices(
                    new ServiceClient.SearchKeywordRequest(
                            null,
                            null
                    )
            );

    if (services == null || services.isEmpty()) {
        return Collections.emptyList();
    }

    services = services.stream()
            .filter(service ->
                    Boolean.TRUE.equals(service.getIsActive())
            )
            .toList();

    // Lấy thông tin nhà cung cấp phục vụ gợi ý.
    List<Long> providerIds = services.stream()
            .map(ServiceResponseDTO::getProviderId)
            .filter(Objects::nonNull)
            .distinct()
            .toList();

    Map<Long, ProviderProfileResponseDTO> providers =
            Collections.emptyMap();

    if (!providerIds.isEmpty()) {
        providers = providerClient
                .getProvidersByIds(providerIds)
                .stream()
                .filter(provider ->
                        provider.getProfileId() != null
                )
                .collect(Collectors.toMap(
                        ProviderProfileResponseDTO::getProfileId,
                        Function.identity(),
                        (first, second) -> first
                ));
    }

    // Key: tên đã chuẩn hóa.
    // Value: gợi ý cùng điểm ưu tiên.
    Map<String, SearchSuggestionItem> suggestions =
            new LinkedHashMap<>();

    for (ServiceResponseDTO service : services) {

        // Ưu tiên tên dịch vụ.
        addSearchSuggestion(
                suggestions,
                service.getName(),
                normalized,
                0
        );

        // Tiếp theo là danh mục dịch vụ.
        addSearchSuggestion(
                suggestions,
                service.getCategoryName(),
                normalized,
                1
        );

        // Tiếp theo là tên nhà cung cấp.
        ProviderProfileResponseDTO provider =
                providers.get(service.getProviderId());

        if (provider != null) {
            addSearchSuggestion(
                    suggestions,
                    provider.getShopName(),
                    normalized,
                    2
            );
        }
    }

    return suggestions.values()
            .stream()
            .sorted(
                    Comparator
                            .comparingInt(
                                    SearchSuggestionItem::score
                            )
                            .thenComparing(
                                    SearchSuggestionItem::name,
                                    String.CASE_INSENSITIVE_ORDER
                            )
            )
            .limit(8)
            .map(SearchSuggestionItem::name)
            .toList();
}

        private record SearchSuggestionItem(
                String name,
                int score
        ) {
        }

        private void addSearchSuggestion(
                Map<String, SearchSuggestionItem> suggestions,
                String value,
                String keyword,
                int sourcePriority
        ) {

        if (!StringUtils.hasText(value)) {
                return;
        }

        String normalizedValue =
                normalizeSearchText(value);

        if (!matchesSearchTokens(normalizedValue, keyword)) {
                return;
        }

        int matchPriority;

        if (normalizedValue.equals(keyword)) {
                matchPriority = 0;
        } else if (normalizedValue.startsWith(keyword)) {
                matchPriority = 1;
        } else {
                matchPriority = 2;
        }

        int score = sourcePriority * 10 + matchPriority;

        SearchSuggestionItem existing =
                suggestions.get(normalizedValue);

        if (existing == null || score < existing.score()) {
                suggestions.put(
                        normalizedValue,
                        new SearchSuggestionItem(
                                value.trim(),
                                score
                        )
                );
        }
        }

        private String normalizeSearchText(String text) {

        if (!StringUtils.hasText(text)) {
                return "";
        }

        String normalized = Normalizer.normalize(
                text.trim().toLowerCase(Locale.ROOT),
                Normalizer.Form.NFD
        );

        return normalized
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd')
                .replaceAll("\\s+", " ")
                .trim();
        }

        private boolean matchesSearchTokens(
                String normalizedText,
                String normalizedKeyword
        ) {

        if (normalizedKeyword.isEmpty()) {
                return true;
        }

        for (String token : normalizedKeyword.split(" ")) {
                if (!normalizedText.contains(token)) {
                return false;
                }
        }

        return true;
        }



        private boolean matchesFullSearch(
                SearchResultDTO result,
                String keyword
        ) {
        String normalizedKeyword =
                normalizeSearchText(keyword);

        if (normalizedKeyword.isEmpty()) {
                return true;
        }

        // Chỉ tìm theo 3 nhóm thông tin.
        String serviceName =
                normalizeSearchText(result.getServiceName());

        String categoryName =
                normalizeSearchText(result.getAdminCategoryName());

        String providerName =
                normalizeSearchText(result.getProviderName());

        return matchesSearchTokens(
                        serviceName,
                        normalizedKeyword
                )
                || matchesSearchTokens(
                        categoryName,
                        normalizedKeyword
                )
                || matchesSearchTokens(
                        providerName,
                        normalizedKeyword
                );
        }



}
