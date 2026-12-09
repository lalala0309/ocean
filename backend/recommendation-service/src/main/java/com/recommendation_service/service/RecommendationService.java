package com.recommendation_service.service;
import lombok.extern.slf4j.Slf4j;
import com.recommendation_service.repository.ServiceViewRepository;
import com.recommendation_service.client.AIRecommendationClient;
import com.recommendation_service.client.ProviderServiceClient;
import com.recommendation_service.client.ServiceServiceClient;
import com.recommendation_service.client.BookingServiceClient;
import com.recommendation_service.client.FavoriteServiceClient;

import com.recommendation_service.dto.InteractionDataDTO;
import com.recommendation_service.dto.ProviderRecommendationDTO;
import com.recommendation_service.dto.RecommendRequestDTO;
import com.recommendation_service.dto.RecommendationItemDTO;
import com.recommendation_service.dto.ServiceDataDTO;
import com.recommendation_service.dto.ServiceRecommendationDTO;
import com.recommendation_service.dto.TrainRequestDTO;
import com.recommendation_service.dto.RecommendationResponseDTO;
import com.recommendation_service.dto.BookingRecommendationDTO;
import com.recommendation_service.dto.FavoriteRecommendationDTO;
import com.recommendation_service.dto.PersonalizedRecommendRequestDTO;
import com.recommendation_service.dto.PersonalizedRecommendationPageDTO;

import com.recommendation_service.enums.InteractionType;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final AIRecommendationClient aiRecommendationClient;
    private final ServiceServiceClient serviceServiceClient;
    private final ProviderServiceClient providerServiceClient;
    private final BookingServiceClient bookingServiceClient;
    private final FavoriteServiceClient favoriteServiceClient;
    private final ServiceViewRepository serviceViewRepository;
         private final RecommendationFallbackService
        recommendationFallbackService;
    public String trainSample() {
        TrainRequestDTO request = new TrainRequestDTO(
                List.of(
                        new ServiceDataDTO(
                                1,
                                "Massage Body",
                                "Dịch vụ massage thư giãn toàn thân",
                                "Spa & Làm đẹp",
                                "Ocean Spa",
                                "Gói massage body thư giãn 60 phút"
                        ),
                        new ServiceDataDTO(
                                2,
                                "Massage Đá Nóng",
                                "Massage thư giãn kết hợp đá nóng",
                                "Spa & Làm đẹp",
                                "Ocean Spa",
                                "Gói massage đá nóng giảm đau nhức 75 phút"
                        )
                ),
                List.of(
                        new InteractionDataDTO(
                                1,
                                1,
                                InteractionType.BOOKING,
                                1.0
                        )
                )
        );

        return aiRecommendationClient.train(request);
    }

/*
 * =========================================================
 * TRAIN AI FROM OCEAN DATA
 * =========================================================
 */

public List<ServiceDataDTO> loadTrainingData() {

    long totalStartedAt =
            System.nanoTime();

    /*
     * =====================================================
     * LOAD SERVICES
     * =====================================================
     */

    long serviceStartedAt =
            System.nanoTime();

    List<ServiceRecommendationDTO> services =
            serviceServiceClient
                    .getServicesForRecommendation();

    long serviceElapsedMs =
            (System.nanoTime() - serviceStartedAt)
                    / 1_000_000;

    log.debug(
            "Ocean services loaded | count={} | elapsed={}ms",
            services.size(),
            serviceElapsedMs
    );

    if (services.isEmpty()) {
        throw new RuntimeException(
                "Không có dữ liệu dịch vụ để huấn luyện AI"
        );
    }

    /*
     * =====================================================
     * COLLECT PROVIDER IDS
     * =====================================================
     */

    List<Long> providerIds = services.stream()
            .map(ServiceRecommendationDTO::getProviderId)
            .filter(providerId -> providerId != null)
            .distinct()
            .toList();

    log.debug(
            "Provider IDs collected | count={}",
            providerIds.size()
    );

    /*
     * =====================================================
     * BATCH LOAD PROVIDERS
     * =====================================================
     */

    long providerStartedAt =
            System.nanoTime();

    List<ProviderRecommendationDTO> providers =
            providerIds.isEmpty()
                    ? List.of()
                    : providerServiceClient
                            .getProvidersByIds(providerIds);

    long providerElapsedMs =
            (System.nanoTime() - providerStartedAt)
                    / 1_000_000;

    log.debug(
            "Providers loaded | count={} | elapsed={}ms",
            providers.size(),
            providerElapsedMs
    );

    /*
     * =====================================================
     * BUILD PROVIDER LOOKUP MAP
     * =====================================================
     */

    Map<Long, ProviderRecommendationDTO> providerMap =
            providers.stream()
                    .collect(Collectors.toMap(
                            ProviderRecommendationDTO::getProfileId,
                            Function.identity(),
                            (first, duplicate) -> first
                    ));

    /*
     * =====================================================
     * BUILD AI TRAINING DATA
     * =====================================================
     */

    long mappingStartedAt =
            System.nanoTime();

    List<ServiceDataDTO> serviceData =
            services.stream()
                    .map(service -> {

                        ProviderRecommendationDTO provider =
                                providerMap.get(
                                        service.getProviderId()
                                );

                        String packageText =
                                service.getPackages() == null
                                        ? ""
                                        : service.getPackages()
                                                .stream()
                                                .map(this::buildPackageText)
                                                .filter(text -> !text.isBlank())
                                                .collect(
                                                        Collectors.joining(" ")
                                                );

                        return new ServiceDataDTO(
                                service.getServiceId().intValue(),
                                valueOrEmpty(
                                        service.getServiceName()
                                ),
                                valueOrEmpty(
                                        service.getDescription()
                                ),
                                valueOrEmpty(
                                        service.getCategoryName()
                                ),
                                provider != null
                                        ? valueOrEmpty(
                                                provider.getShopName()
                                        )
                                        : "",
                                packageText
                        );
                    })
                    .toList();

    long mappingElapsedMs =
            (System.nanoTime() - mappingStartedAt)
                    / 1_000_000;

    log.debug(
            "Training data prepared | services={} | elapsed={}ms",
            serviceData.size(),
            mappingElapsedMs
    );

    /*
     * =====================================================
     * BUILD TRAINING REQUEST
     * =====================================================
     */

        return serviceData;
}


// =====================================================
// HUẤN LUYỆN AI TỪ DỮ LIỆU OCEAN
// =====================================================

public String trainFromOceanData() {

    List<ServiceDataDTO> serviceData =
            loadTrainingData();

    return trainWithData(serviceData);
}


// =====================================================
// HUẤN LUYỆN VỚI DỮ LIỆU ĐÃ CHUẨN BỊ
// =====================================================

public String trainWithData(
        List<ServiceDataDTO> serviceData
) {

    if (serviceData == null || serviceData.isEmpty()) {

        throw new IllegalStateException(
                "Không có dữ liệu dịch vụ để huấn luyện AI"
        );
    }

    long startedAt = System.nanoTime();

    TrainRequestDTO request =
            new TrainRequestDTO(
                    serviceData,
                    List.of()
            );

    String result =
            aiRecommendationClient.train(request);

    long elapsedMs =
            (System.nanoTime() - startedAt)
                    / 1_000_000;

    log.info(
            "AI training completed | services={} | elapsed={}ms",
            serviceData.size(),
            elapsedMs
    );

    return result;
}
        /*
        * =========================================================
        * BUILD USER INTERACTIONS
        * =========================================================
        *
        * BOOKING  : 3.0 x số lần hoàn thành.
        * FAVORITE : 2.0 mỗi dịch vụ yêu thích.
        * VIEW     : 1.0 mỗi bản ghi lịch sử xem.
        *
        * Đo thời gian truy xuất từng nguồn dữ liệu.
        * Giữ nguyên nghiệp vụ và trọng số tương tác.
        */

        private List<InteractionDataDTO> buildInteractions(
                Long userId
        ) {
        long totalStartedAt =
                System.nanoTime();

        List<InteractionDataDTO> interactions =
                new ArrayList<>();

        /*
        * =====================================================
        * BOOKING INTERACTIONS
        * =====================================================
        */

        long bookingStartedAt =
                System.nanoTime();

        List<BookingRecommendationDTO> bookings =
                bookingServiceClient
                        .getCompletedBookingsForRecommendation(
                                userId
                        );

        long bookingElapsedMs =
                (System.nanoTime() - bookingStartedAt)
                        / 1_000_000;

        for (BookingRecommendationDTO booking : bookings) {

                if (
                booking.getServiceId() == null ||
                booking.getCompletedCount() == null ||
                booking.getCompletedCount() <= 0
                ) {
                continue;
                }

                double bookingWeight =
                        booking.getCompletedCount() * 3.0;

                interactions.add(
                        new InteractionDataDTO(
                                userId.intValue(),
                                booking.getServiceId().intValue(),
                                InteractionType.BOOKING,
                                bookingWeight
                        )
                );
        }

        /*
        * =====================================================
        * FAVORITE INTERACTIONS
        * =====================================================
        */

        long favoriteStartedAt =
                System.nanoTime();

        List<FavoriteRecommendationDTO> favorites =
                favoriteServiceClient
                        .getFavoriteServicesForRecommendation(
                                userId
                        );

        long favoriteElapsedMs =
                (System.nanoTime() - favoriteStartedAt)
                        / 1_000_000;

        for (FavoriteRecommendationDTO favorite : favorites) {

                if (favorite.getServiceId() == null) {
                continue;
                }

                interactions.add(
                        new InteractionDataDTO(
                                userId.intValue(),
                                favorite.getServiceId().intValue(),
                                InteractionType.FAVORITE,
                                2.0
                        )
                );
        }

        /*
        * =====================================================
        * VIEW INTERACTIONS
        * =====================================================
        *
        * Sử dụng Scalar Projection.
        * Không tải toàn bộ ServiceView Entity.
        */

        long viewStartedAt =
                System.nanoTime();

        List<Long> viewedServiceIds =
                serviceViewRepository
                        .findServiceIdsByUserId(
                                userId
                        );

        long viewElapsedMs =
                (System.nanoTime() - viewStartedAt)
                        / 1_000_000;

        for (Long viewedServiceId : viewedServiceIds) {

                if (viewedServiceId == null) {
                continue;
                }

                interactions.add(
                        new InteractionDataDTO(
                                userId.intValue(),
                                viewedServiceId.intValue(),
                                InteractionType.VIEW,
                                1.0
                        )
                );
        }

        /*
        * =====================================================
        * PERFORMANCE STATISTICS
        * =====================================================
        */

        long totalElapsedMs =
                (System.nanoTime() - totalStartedAt)
                        / 1_000_000;

        log.debug(
                "Interactions | booking={} | favorite={} | view={} | total={}",
                bookings.size(),
                favorites.size(),
                viewedServiceIds.size(),
                interactions.size()
        );

        log.debug(
                "Interaction loading | booking={}ms | favorite={}ms | view={}ms | total={}ms",
                bookingElapsedMs,
                favoriteElapsedMs,
                viewElapsedMs,
                totalElapsedMs
        );

        return interactions;
        }

    private String buildPackageText(
            ServiceRecommendationDTO.PackageDTO pkg
    ) {
        if (pkg == null) {
            return "";
        }

        return String.join(
                " ",
                valueOrEmpty(pkg.getPackageName()),
                valueOrEmpty(pkg.getPackageDescription())
        ).trim();
    }

    private String valueOrEmpty(String value) {
        return value != null ? value : "";
    }

    public List<RecommendationItemDTO> similarSample() {
        RecommendRequestDTO request = new RecommendRequestDTO(
                10,
                true
        );

        return aiRecommendationClient.recommendSimilarServices(
                2,
                request
        );
    }

    public List<RecommendationItemDTO> testRecommendForUser(
                Long userId
        ) {
        List<InteractionDataDTO> interactions =
                buildInteractions(userId);

        PersonalizedRecommendRequestDTO request =
                new PersonalizedRecommendRequestDTO(
                        interactions,
                        10
                );

        return aiRecommendationClient.recommendForUser(
                userId.intValue(),
                request
        );
    }



        public PersonalizedRecommendationPageDTO recommendForUser(
                Long userId,
                int page,
                int size
        ) {

        if (userId == null || userId <= 0) {

                throw new IllegalArgumentException(
                        "userId không hợp lệ"
                );
        }

        int safePage = Math.max(page, 0);

        int safeSize = Math.min(
                Math.max(size, 1),
                20
        );

        List<RecommendationResponseDTO> validRecommendations;

        String fallbackReason = null;

        try {

                // =================================================
                // 1. LẤY TƯƠNG TÁC KHÁCH HÀNG
                // =================================================

                List<InteractionDataDTO> interactions =
                        buildInteractions(userId);


                // =================================================
                // 2. KHÁCH HÀNG CHƯA CÓ TƯƠNG TÁC
                // =================================================

                if (interactions == null || interactions.isEmpty()) {

                validRecommendations = List.of();

                fallbackReason = "COLD_START";

                } else {

                // =============================================
                // 3. ĐỀ XUẤT CÁ NHÂN HÓA BẰNG AI
                // =============================================

                long requiredItems =
                        ((long) safePage + 1) * safeSize + 1;

                int requiredLimit = (int) Math.min(
                        Math.max(requiredItems * 3, 48),
                        200
                );

                PersonalizedRecommendRequestDTO request =
                        new PersonalizedRecommendRequestDTO(
                                interactions,
                                requiredLimit
                        );

                List<RecommendationItemDTO> recommendations =
                        aiRecommendationClient.recommendForUser(
                                userId.intValue(),
                                request
                        );


                // =============================================
                // 4. LỌC DỊCH VỤ HỢP LỆ
                // =============================================

                validRecommendations =
                        recommendations == null
                                ? List.of()
                                : mapRecommendationResponses(
                                        recommendations
                                );

                log.info(
                        "Recommendation | userId={} | interactions={} | aiCandidates={} | validCandidates={}",

                        userId,

                        interactions.size(),

                        recommendations == null
                                ? 0
                                : recommendations.size(),

                        validRecommendations.size()
                );

                if (validRecommendations.isEmpty()) {

                        fallbackReason = "POPULAR_FALLBACK";
                }
                }

        } catch (Exception exception) {

                // Không làm gián đoạn Home khi nguồn đề xuất gặp lỗi.

                log.warn(
                        "Recommendation unavailable | userId={}",
                        userId,
                        exception
                );

                validRecommendations = List.of();

                fallbackReason = "POPULAR_FALLBACK";
        }


        // =====================================================
        // 5. COLD START HOẶC FALLBACK
        // =====================================================

        if (fallbackReason != null) {

                log.info(
                        "Recommendation fallback | userId={} | reason={}",
                        userId,
                        fallbackReason
                );

                return recommendationFallbackService.recommendForUser(
                        safePage,
                        safeSize,
                        fallbackReason
                );
        }


        // =====================================================
        // 6. PHÂN TRANG SAU KHI LỌC
        // =====================================================

        long offset = (long) safePage * safeSize;

        if (offset >= validRecommendations.size()) {

                return new PersonalizedRecommendationPageDTO(
                        List.of(),
                        safePage,
                        safeSize,
                        false
                );
        }

        int fromIndex = (int) offset;

        int toIndex = Math.min(
                fromIndex + safeSize,
                validRecommendations.size()
        );

        List<RecommendationResponseDTO> content =
                new ArrayList<>(
                        validRecommendations.subList(
                                fromIndex,
                                toIndex
                        )
                );

        return new PersonalizedRecommendationPageDTO(
                content,
                safePage,
                safeSize,
                validRecommendations.size() > toIndex
        );
        }



        public List<RecommendationResponseDTO> recommendSimilarServices(
                Integer serviceId,
                int page,
                int size
        ) {

        if (serviceId == null || serviceId <= 0) {
                return List.of();
        }

        int safePage = Math.max(page, 0);

        int safeSize = Math.min(
                Math.max(size, 1),
                20
        );

        // Lấy nhiều ứng viên để tránh thiếu dữ liệu sau khi lọc.
        long requiredItems =
                ((long) safePage + 1) * safeSize + 1;

        int requiredLimit = (int) Math.min(
                Math.max(requiredItems * 3, 48),
                200
        );

        RecommendRequestDTO request =
                new RecommendRequestDTO(
                        requiredLimit,
                        true
                );

        List<RecommendationItemDTO> recommendations =
                aiRecommendationClient.recommendSimilarServices(
                        serviceId,
                        request
                );

        if (recommendations == null || recommendations.isEmpty()) {

                log.info(
                        "Similar recommendation | serviceId={} | aiCandidates=0",
                        serviceId
                );

                return List.of();
        }

        // Lọc dịch vụ hợp lệ trước khi phân trang.
        List<RecommendationResponseDTO> validRecommendations =
                mapRecommendationResponses(recommendations);

        log.info(
                "Similar recommendation | serviceId={} | aiCandidates={} | validCandidates={}",
                serviceId,
                recommendations.size(),
                validRecommendations.size()
        );

        long offset = (long) safePage * safeSize;

        if (offset >= validRecommendations.size()) {
                return List.of();
        }

        int fromIndex = (int) offset;

        int toIndex = Math.min(
                fromIndex + safeSize,
                validRecommendations.size()
        );

        return new ArrayList<>(
                validRecommendations.subList(
                        fromIndex,
                        toIndex
                )
        );
        }

    
    private List<RecommendationResponseDTO> mapRecommendationResponses(
                List<RecommendationItemDTO> recommendations
        ) {
        if (recommendations == null || recommendations.isEmpty()) {
                return List.of();
        }

        // Lấy danh sách serviceId mà AI đã gợi ý
        List<Long> serviceIds = recommendations.stream()
                .filter(item ->
                        item != null
                                && item.getServiceId() != null
                )
                .map(item -> item.getServiceId().longValue())
                .distinct()
                .toList();

        if (serviceIds.isEmpty()) {
                return List.of();
        }

        // Chỉ lấy đúng các dịch vụ mà AI đã gợi ý
        List<ServiceRecommendationDTO> services =
                serviceServiceClient
                        .getServicesForRecommendationByIds(serviceIds);

        // Chuyển danh sách dịch vụ thành Map để tìm nhanh theo serviceId
        Map<Long, ServiceRecommendationDTO> serviceMap =
                services.stream()
                        .filter(service ->
                                service != null
                                        && service.getServiceId() != null
                        )
                        .collect(Collectors.toMap(
                                ServiceRecommendationDTO::getServiceId,
                                Function.identity(),
                                (first, duplicate) -> first
                        ));
                if (serviceMap.isEmpty()) {
                        return List.of();
                }

        /*
        * =====================================================
        * COLLECT PROVIDER IDS
        * =====================================================
        *
        * Sử dụng danh sách serviceId đã được chuẩn hóa
        * và loại bỏ trùng lặp ở bước trước.
        */

        List<Long> providerIds = serviceIds.stream()
                .map(serviceMap::get)
                .filter(service -> service != null)
                .map(ServiceRecommendationDTO::getProviderId)
                .filter(providerId -> providerId != null)
                .distinct()
                .toList();

        // Gọi Provider Service lấy thông tin provider
        List<ProviderRecommendationDTO> providers =
                providerIds.isEmpty()
                        ? List.of()
                        : providerServiceClient.getProvidersByIds(providerIds);

        // Chuyển provider thành Map để tìm nhanh theo providerId
        Map<Long, ProviderRecommendationDTO> providerMap =
                providers.stream()
                        .filter(provider ->
                                provider != null
                                        && provider.getProfileId() != null
                        )
                        .collect(Collectors.toMap(
                                ProviderRecommendationDTO::getProfileId,
                                Function.identity(),
                                (first, duplicate) -> first
                        ));

                if (providerMap.isEmpty()) {
                        return List.of();
                }

        // Ghép kết quả AI + service + provider
        return recommendations.stream()
                .map(item -> {

                        if (item == null || item.getServiceId() == null) {
                        return null;
                        }

                        ServiceRecommendationDTO service =
                                serviceMap.get(
                                        item.getServiceId().longValue()
                                );

                        if (service == null) {
                        return null;
                        }

                        ProviderRecommendationDTO provider =
                                service.getProviderId() == null
                                        ? null
                                        : providerMap.get(
                                                service.getProviderId()
                                        );

                        /*
                        * Không recommend nếu:
                        * - Không có provider
                        * - Provider không ACTIVE
                        * - Provider đang đóng cửa
                        */
                        // Không đề xuất nếu nhà cung cấp không tồn tại.
                        if (provider == null) {
                        return null;
                        }

                        // Không đề xuất nhà cung cấp ngừng hoạt động.
                        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
                        return null;
                        }

                        // Không loại bỏ nhà cung cấp chỉ vì đang đóng cửa.
                        // Khách hàng vẫn có thể xem và đặt lịch trước.

                        RecommendationResponseDTO response =
                                new RecommendationResponseDTO();

                        response.setServiceId(service.getServiceId());
                        response.setServiceName(service.getServiceName());
                        response.setDescription(service.getDescription());
                        response.setCategoryName(service.getCategoryName());
                        response.setProviderId(service.getProviderId());
                        response.setImageUrl(service.getImageUrl());

                        response.setLowestPrice(
                                findLowestPrice(service.getPackages())
                        );

                        response.setBookingCount(
                                service.getBookingCount() != null
                                        ? service.getBookingCount()
                                        : 0L
                        );

                        response.setReviewCount(
                                service.getRatingCount() != null
                                        ? service.getRatingCount()
                                        : 0L
                        );

                        response.setAverageRating(
                                service.getRatingAvg() != null
                                        ? service.getRatingAvg()
                                        : BigDecimal.ZERO
                        );
                        response.setProviderName(
                                provider.getShopName()
                        );

                        response.setProviderAvatarUrl(
                                provider.getAvatarUrl()
                        );

                        response.setProviderStatus(
                                provider.getStatus()
                        );

                        response.setProviderOpen(
                                provider.getIsOpen()
                        );

                        response.setProvinceCode(
                                provider.getProvinceCode()
                        );

                        response.setCommuneCode(
                                provider.getCommuneCode()
                        );

                        response.setAddressText(
                                provider.getAddressText()
                        );

                        response.setScore(item.getScore());
                        response.setReasonType(item.getReasonType());

                        return response;
                })
                .filter(response -> response != null)
                .toList();
    }

    private BigDecimal findLowestPrice(
                List<ServiceRecommendationDTO.PackageDTO> packages
        ) {
        if (packages == null || packages.isEmpty()) {
                return null;
        }

        return packages.stream()
                .filter(pkg -> pkg != null && pkg.getPrice() != null)
                .map(ServiceRecommendationDTO.PackageDTO::getPrice)
                .min(BigDecimal::compareTo)
                .orElse(null);
    }
}