
package com.search_service.service.impl;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.ArrayList;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.search_service.dto.response.HomeServicePageResponse;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceClient;

import com.search_service.dto.SearchResultDTO;
import com.search_service.dto.external.ServiceResponseDTO;

import com.search_service.dto.response.HomeProviderResponse;
import com.search_service.dto.response.HomeServiceResponse;

import com.search_service.service.HomeService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class HomeServiceImpl implements HomeService {

    private final ServiceClient serviceClient;

    private final ProviderClient providerClient;

    // =====================================================
    // CẤU HÌNH CACHE
    // =====================================================

    private static final int CACHE_DURATION_SECONDS = 30;

    private static final int FEATURED_PROVIDER_LIMIT = 8;

    private final Cache<Boolean, HomeServiceResponse> homeCache =
            Caffeine.newBuilder()

                    .maximumSize(2)

                    .expireAfterWrite(
                            CACHE_DURATION_SECONDS,
                            TimeUnit.SECONDS
                    )

                    .build();

        
    // =====================================================
    // CACHE DANH SÁCH XEM TẤT CẢ
    // =====================================================

    private record PageCacheKey(

            String group,

            Long afterCount,

            Long afterId,

            int size

    ) {
    }

    private final Cache<PageCacheKey, HomeServicePageResponse>
            homePageCache = Caffeine.newBuilder()

            .maximumSize(500)

            .expireAfterWrite(
                    30,
                    TimeUnit.SECONDS
            )

            .build();

    private static final int PAGE_BATCH_SIZE = 40;


    // =====================================================
    // LẤY DỮ LIỆU HOME
    // =====================================================

    @Override
    public HomeServiceResponse getHome(
            boolean discountOnly
    ) {

        return homeCache.get(
                discountOnly,
                this::loadHomeData
        );
    }

    // =====================================================
    // TỔNG HỢP DỮ LIỆU TỪ CÁC MICROSERVICE
    // =====================================================

    private HomeServiceResponse loadHomeData(
            boolean discountOnly
    ) {

        long startedAt = System.nanoTime();

        // =================================================
        // 1. LẤY DANH SÁCH DỊCH VỤ
        // =================================================

        List<ServiceResponseDTO> services =
                serviceClient.getHomeCandidates(
                        discountOnly
                );

        if (services == null || services.isEmpty()) {

            return emptyResponse();
        }

        // =================================================
        // 2. LẤY DANH SÁCH ID NHÀ CUNG CẤP
        // =================================================

        List<Long> providerIds = services.stream()

                .map(ServiceResponseDTO::getProviderId)

                .filter(Objects::nonNull)

                .distinct()

                .toList();

        if (providerIds.isEmpty()) {

            return emptyResponse();
        }

        // =================================================
        // 3. LẤY THÔNG TIN NHÀ CUNG CẤP THEO LÔ
        // =================================================

        List<HomeProviderResponse> providers =
                providerClient.getHomeProfiles(
                        providerIds
                );

        if (providers == null || providers.isEmpty()) {

            return emptyResponse();
        }

        // =================================================
        // 4. TẠO MAP NHÀ CUNG CẤP
        // =================================================

        Map<Long, HomeProviderResponse> providerMap =
                providers.stream()

                        .filter(Objects::nonNull)

                        .filter(provider ->
                                provider.profileId() != null
                        )

                        .collect(Collectors.toMap(

                                HomeProviderResponse::profileId,

                                Function.identity(),

                                (first, second) -> first
                        ));

        // =================================================
        // 5. LỌC VÀ CHUYỂN ĐỔI DỮ LIỆU DỊCH VỤ
        // =================================================

        List<SearchResultDTO> serviceCards =
                services.stream()

                        .filter(Objects::nonNull)

                        // Dịch vụ đang hoạt động.
                        .filter(service ->
                                Boolean.TRUE.equals(
                                        service.getIsActive()
                                )
                        )

                        // Có nhà cung cấp hợp lệ.
                        .filter(service ->
                                providerMap.containsKey(
                                        service.getProviderId()
                                )
                        )

                        // Có thông tin giá dịch vụ.
                        .filter(service ->
                                service.getOriginalMinPrice() != null
                        )

                        // Chỉ lấy ưu đãi nếu được yêu cầu.
                        .filter(service ->
                                !discountOnly ||
                                Boolean.TRUE.equals(
                                        service.getHasDiscount()
                                )
                        )

                        // Ưu tiên dịch vụ có nhiều lượt đặt.
                        .sorted(
                                Comparator.comparingLong(
                                        (ServiceResponseDTO service) ->

                                                service.getBookingCount() != null
                                                        ? service.getBookingCount()
                                                        : 0L
                                )

                                .reversed()

                                .thenComparing(
                                        ServiceResponseDTO::getServiceId
                                )
                        )

                        // Kết hợp dịch vụ và nhà cung cấp.
                        .map(service ->

                                toSearchResult(

                                        service,

                                        providerMap.get(
                                                service.getProviderId()
                                        )
                                )
                        )

                        .toList();

        // =================================================
        // 6. XÁC ĐỊNH NHÀ CUNG CẤP CÓ DỊCH VỤ HỢP LỆ
        // =================================================

        Set<Long> eligibleProviderIds =
                serviceCards.stream()

                        .map(
                                SearchResultDTO::getProviderId
                        )

                        .collect(Collectors.toSet());

        // =================================================
        // 7. LẤY DANH SÁCH NHÀ CUNG CẤP NỔI BẬT
        // =================================================

        List<HomeProviderResponse> featuredProviders =
                providerMap.values()

                        .stream()

                        .filter(provider ->

                                eligibleProviderIds.contains(
                                        provider.profileId()
                                )
                        )

                        .sorted(
                                Comparator.comparingLong(
                                        (HomeProviderResponse provider) ->

                                                provider.bookingCount() != null
                                                        ? provider.bookingCount()
                                                        : 0L
                                )

                                .reversed()

                                .thenComparing(
                                        HomeProviderResponse::profileId
                                )
                        )

                        .limit(
                                FEATURED_PROVIDER_LIMIT
                        )

                        .toList();

        // =================================================
        // 8. GHI LOG THỜI GIAN XỬ LÝ
        // =================================================

        long elapsedMs =
                (System.nanoTime() - startedAt)
                        / 1_000_000;

        log.info(

                "Home data: discountOnly={}, services={}, providers={}, elapsedMs={}",

                discountOnly,

                serviceCards.size(),

                featuredProviders.size(),

                elapsedMs
        );

        // =================================================
        // 9. TRẢ KẾT QUẢ
        // =================================================

        return new HomeServiceResponse(

                serviceCards,

                featuredProviders
        );
    }


    // =====================================================
    // HOME - XEM TẤT CẢ DỊCH VỤ
    // =====================================================

    @Override
    public HomeServicePageResponse getServicePage(

            String group,

            String cursor,

            int size
    ) {

        if (!Set.of(
                "discovery",
                "promotions",
                "popular"
        ).contains(group)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Nhóm dịch vụ không hợp lệ"
            );
        }

        int safeSize = Math.max(
                1,
                Math.min(size, 20)
        );

        Long afterCount = null;

        Long afterId = null;

        if (cursor != null && !cursor.isBlank()) {

            try {

                String[] parts = cursor.split(":", -1);

                if (parts.length != 2) {
                    throw new IllegalArgumentException();
                }

                afterCount = Long.parseLong(parts[0]);

                afterId = Long.parseLong(parts[1]);

                if (afterCount < 0 || afterId <= 0) {

                    throw new IllegalArgumentException();
                }

            } catch (IllegalArgumentException exception) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cursor không hợp lệ"
                );
            }
        }

        PageCacheKey key = new PageCacheKey(
                group,
                afterCount,
                afterId,
                safeSize
        );

        return homePageCache.get(
                key,
                this::loadServicePage
        );
    }
    


    // =====================================================
    // TẢI DỮ LIỆU PHÂN TRANG TỪ CÁC MICROSERVICE
    // =====================================================

    private HomeServicePageResponse loadServicePage(
            PageCacheKey key
    ) {

        long startedAt = System.nanoTime();

        boolean discountOnly =
                "promotions".equals(key.group());

        boolean popularOnly =
                "popular".equals(key.group());

        Long afterCount = key.afterCount();

        Long afterId = key.afterId();

        int size = key.size();

        List<SearchResultDTO> results =
                new ArrayList<>();

        List<String> resultCursors =
                new ArrayList<>();

        // Lấy thêm một dịch vụ hợp lệ để xác định
        // chính xác còn trang tiếp theo hay không.

        int requiredSize = size + 1;

        while (results.size() < requiredSize) {

            // =============================================
            // 1. LẤY ỨNG VIÊN DỊCH VỤ THEO LÔ
            // =============================================

            List<ServiceResponseDTO> candidates =
                    serviceClient.getPagedHomeCandidates(
                            discountOnly,
                            popularOnly,
                            afterCount,
                            afterId,
                            PAGE_BATCH_SIZE
                    );

            if (candidates == null || candidates.isEmpty()) {
                break;
            }

            // =============================================
            // 2. LẤY NHÀ CUNG CẤP THEO LÔ
            // =============================================

            List<Long> providerIds = candidates.stream()

                    .filter(Objects::nonNull)

                    .map(ServiceResponseDTO::getProviderId)

                    .filter(Objects::nonNull)

                    .distinct()

                    .toList();

            List<HomeProviderResponse> providers =
                    providerIds.isEmpty()
                            ? List.of()
                            : providerClient.getHomeProfiles(
                                    providerIds
                            );

            Map<Long, HomeProviderResponse> providerMap =
                    providers == null

                            ? Map.of()

                            : providers.stream()

                                    .filter(Objects::nonNull)

                                    .filter(provider ->
                                            provider.profileId() != null
                                    )

                                    .collect(Collectors.toMap(
                                            HomeProviderResponse::profileId,
                                            Function.identity(),
                                            (first, second) -> first
                                    ));

            // =============================================
            // 3. LỌC VÀ CHUYỂN ĐỔI DỊCH VỤ
            // =============================================

            for (ServiceResponseDTO service : candidates) {

                if (
                        service == null ||
                        service.getServiceId() == null
                ) {
                    continue;
                }

                long bookingCount =
                        service.getBookingCount() != null
                                ? service.getBookingCount()
                                : 0L;

                // Cập nhật vị trí quét dữ liệu.
                afterCount = bookingCount;

                afterId = service.getServiceId();

                if (!Boolean.TRUE.equals(
                        service.getIsActive()
                )) {
                    continue;
                }

                HomeProviderResponse provider =
                        providerMap.get(
                                service.getProviderId()
                        );

                if (provider == null) {
                    continue;
                }

                if (!"ACTIVE".equalsIgnoreCase(
                        String.valueOf(provider.accountStatus())
                )) {
                    continue;
                }

                if (service.getOriginalMinPrice() == null) {
                    continue;
                }

                if (
                        discountOnly &&
                        !Boolean.TRUE.equals(
                                service.getHasDiscount()
                        )
                ) {
                    continue;
                }

                if (popularOnly && bookingCount <= 0) {
                    continue;
                }

                results.add(
                        toSearchResult(
                                service,
                                provider
                        )
                );

                resultCursors.add(
                        bookingCount + ":" +
                        service.getServiceId()
                );

                if (results.size() >= requiredSize) {
                    break;
                }
            }

            // Không còn ứng viên ở DB.
            if (candidates.size() < PAGE_BATCH_SIZE) {
                break;
            }

            if (afterId == null) {
                break;
            }
        }

        // =============================================
        // 4. TẠO KẾT QUẢ PHÂN TRANG
        // =============================================

        boolean hasNext =
                results.size() > size;

        List<SearchResultDTO> content =
                hasNext

                        ? List.copyOf(
                                results.subList(0, size)
                        )

                        : List.copyOf(results);

        String nextCursor = hasNext

                ? resultCursors.get(size - 1)

                : null;

        log.info(

                "Home page: group={}, size={}, returned={}, hasNext={}, elapsedMs={}",

                key.group(),

                size,

                content.size(),

                hasNext,

                (System.nanoTime() - startedAt) / 1_000_000
        );

        return new HomeServicePageResponse(

                content,

                size,

                hasNext,

                nextCursor
        );
    }

    // =====================================================
    // CHUYỂN ĐỔI DỮ LIỆU PHỤC VỤ SERVICE CARD
    // =====================================================

    private SearchResultDTO toSearchResult(

            ServiceResponseDTO service,

            HomeProviderResponse provider

    ) {

        return SearchResultDTO.builder()

                // =========================================
                // THÔNG TIN DỊCH VỤ
                // =========================================

                .serviceId(
                        service.getServiceId()
                )

                .serviceName(
                        service.getName()
                )

                .thumbnail(
                        service.getImageUrl()
                )

                .shortDescription(
                        service.getShortDescription()
                )

                // =========================================
                // THÔNG TIN NHÀ CUNG CẤP
                // =========================================

                .providerId(
                        provider.profileId()
                )

                .providerName(
                        provider.shopName()
                )

                .providerAvatar(
                        provider.avatarUrl()
                )

                .providerAccountStatus(
                        provider.accountStatus()
                )

                .currentOpen(
                        provider.currentOpen()
                )

                // =========================================
                // THÔNG TIN DANH MỤC
                // =========================================

                .adminCategoryId(

                        service.getParentCategoryId() != null

                                ? service.getParentCategoryId()

                                : service.getCategoryId()
                )

                .adminCategoryName(

                        service.getParentCategoryName() != null

                                ? service.getParentCategoryName()

                                : service.getCategoryName()
                )

                // =========================================
                // THỐNG KÊ DỊCH VỤ
                // =========================================

                .ratingAvg(
                        service.getRatingAvg()
                )

                .ratingCount(
                        service.getRatingCount()
                )

                .bookingCount(
                        service.getBookingCount()
                )

                // =========================================
                // THÔNG TIN GIÁ
                // =========================================

                .minPrice(
                        service.getOriginalMinPrice()
                )

                .originalMinPrice(
                        service.getOriginalMinPrice()
                )

                .discountedMinPrice(
                        service.getDiscountedMinPrice()
                )

                // =========================================
                // THÔNG TIN ƯU ĐÃI
                // =========================================

                .hasDiscount(
                        service.getHasDiscount()
                )

                .discountScope(
                        service.getDiscountScope()
                )

                .discountType(
                        service.getDiscountType()
                )

                .discountValue(
                        service.getDiscountValue()
                )

                .discountEndAt(
                        service.getDiscountEndAt()
                )

                .build();
    }

    // =====================================================
    // RESPONSE RỖNG
    // =====================================================

    private HomeServiceResponse emptyResponse() {

        return new HomeServiceResponse(

                List.of(),

                List.of()
        );
    }
}
