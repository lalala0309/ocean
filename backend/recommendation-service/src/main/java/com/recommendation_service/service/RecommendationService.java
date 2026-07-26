package com.recommendation_service.service;

import com.recommendation_service.entity.ServiceView;
import com.recommendation_service.repository.ServiceViewRepository;

import com.recommendation_service.client.AIRecommendationClient;
import com.recommendation_service.client.ProviderServiceClient;
import com.recommendation_service.client.ServiceServiceClient;
import com.recommendation_service.client.BookingServiceClient;
import com.recommendation_service.client.FavoriteServiceClient;
import com.recommendation_service.client.SearchServiceClient;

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
import com.recommendation_service.dto.SearchRecommendationDTO;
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

@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final AIRecommendationClient aiRecommendationClient;
    private final ServiceServiceClient serviceServiceClient;
    private final ProviderServiceClient providerServiceClient;
    private final BookingServiceClient bookingServiceClient;
    private final FavoriteServiceClient favoriteServiceClient;
    private final SearchServiceClient searchServiceClient;
    private final ServiceViewRepository serviceViewRepository;
         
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

    public String trainFromOceanData() {

        List<ServiceRecommendationDTO> services =
                serviceServiceClient.getServicesForRecommendation();

        System.out.println("Ocean services for AI = " + services.size());

        if (services.isEmpty()) {
            throw new RuntimeException(
                    "Không có dữ liệu dịch vụ để huấn luyện AI"
            );
        }

        List<Long> providerIds = services.stream()
                .map(ServiceRecommendationDTO::getProviderId)
                .filter(providerId -> providerId != null)
                .distinct()
                .toList();

        System.out.println("Provider ids = " + providerIds);

        List<ProviderRecommendationDTO> providers =
                providerIds.isEmpty()
                        ? List.of()
                        : providerServiceClient.getProvidersByIds(providerIds);

        System.out.println("Providers loaded = " + providers.size());

        Map<Long, ProviderRecommendationDTO> providerMap =
                providers.stream()
                        .collect(Collectors.toMap(
                                ProviderRecommendationDTO::getProfileId,
                                Function.identity(),
                                (first, duplicate) -> first
                        ));

        System.out.println("Provider map size = " + providerMap.size());

        List<ServiceDataDTO> serviceData = services.stream()
                .map(service -> {

                    ProviderRecommendationDTO provider =
                            providerMap.get(service.getProviderId());

                    String packageText =
                            service.getPackages() == null
                                    ? ""
                                    : service.getPackages().stream()
                                            .map(pkg -> buildPackageText(pkg))
                                            .filter(text -> !text.isBlank())
                                            .collect(Collectors.joining(" "));

                    return new ServiceDataDTO(
                            service.getServiceId().intValue(),
                            valueOrEmpty(service.getServiceName()),
                            valueOrEmpty(service.getDescription()),
                            valueOrEmpty(service.getCategoryName()),
                            provider != null
                                    ? valueOrEmpty(provider.getShopName())
                                    : "",
                            packageText
                    );
                })
                .toList();

        System.out.println("ServiceData created = " + serviceData.size());

        TrainRequestDTO request = new TrainRequestDTO(
                serviceData,
                List.of()
        );

        String result = aiRecommendationClient.train(request);

        System.out.println("AI training result = " + result);

        return result;
    }

        /**
        * Gom dữ liệu hành vi của một người dùng
        * từ Booking, Favorite và View.
        *
        * Search chỉ được lấy để log/thống kê,
        * không gửi sang AI vì không có serviceId cụ thể.
        */
    private List<InteractionDataDTO> buildInteractions(
                Long userId
        ) {
        List<InteractionDataDTO> interactions =
                new ArrayList<>();

        /*
        * BOOKING
        * Trọng số:
        * 3.0 x số lần hoàn thành
        */
        List<BookingRecommendationDTO> bookings =
                bookingServiceClient
                        .getCompletedBookingsForRecommendation(
                                userId
                        );

        for (
                BookingRecommendationDTO booking :
                bookings
        ) {
                if (
                booking.getServiceId() == null ||
                booking.getCompletedCount() == null ||
                booking.getCompletedCount() <= 0
                ) {
                continue;
                }

                double bookingWeight =
                        booking.getCompletedCount()
                                * 3.0;

                interactions.add(
                        new InteractionDataDTO(
                                userId.intValue(),
                                booking
                                        .getServiceId()
                                        .intValue(),
                                InteractionType.BOOKING,
                                bookingWeight
                        )
                );
        }

        /*
        * FAVORITE
        * Trọng số cố định: 2.0
        */
        List<FavoriteRecommendationDTO> favorites =
                favoriteServiceClient
                        .getFavoriteServicesForRecommendation(
                                userId
                        );

        for (
                FavoriteRecommendationDTO favorite :
                favorites
        ) {
                if (
                favorite.getServiceId() == null
                ) {
                continue;
                }

                interactions.add(
                        new InteractionDataDTO(
                                userId.intValue(),
                                favorite
                                        .getServiceId()
                                        .intValue(),
                                InteractionType.FAVORITE,
                                2.0
                        )
                );
        }

        /*
        * VIEW
        * Mỗi bản ghi View hợp lệ có trọng số 1.0.
        *
        * Do backend đã chống trùng cùng user-service
        * trong 30 phút nên refresh liên tục
        * không tạo quá nhiều interaction.
        */
        List<ServiceView> views =
                serviceViewRepository
                        .findByUserId(
                                userId
                        );

        for (
                ServiceView view :
                views
        ) {
                if (
                view.getServiceId() == null
                ) {
                continue;
                }

                interactions.add(
                        new InteractionDataDTO(
                                userId.intValue(),
                                view.getServiceId()
                                        .intValue(),
                                InteractionType.VIEW,
                                1.0
                        )
                );
        }

        /*
        * Search vẫn lấy để log/thống kê,
        * nhưng không thêm vào interactions.
        */
        List<SearchRecommendationDTO> searches =
                searchServiceClient
                        .getSearchHistoryForRecommendation(
                                userId
                        );

        System.out.println(
                "Interactions user=" + userId
                        + ", booking="
                        + bookings.size()
                        + ", favorite="
                        + favorites.size()
                        + ", view="
                        + views.size()
                        + ", search="
                        + searches.size()
                        + ", created="
                        + interactions.size()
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

        /*
        * Không cho page âm.
        */
        int safePage = Math.max(page, 0);

        /*
        * Mỗi lượt tối thiểu 1 item,
        * tối đa 20 item để tránh client yêu cầu quá nhiều.
        */
        int safeSize = Math.min(
                Math.max(size, 1),
                20
        );

        /*
        * Ví dụ:
        *
        * page = 0, size = 8
        * cần lấy 9 kết quả để kiểm tra hasNext.
        *
        * page = 1, size = 8
        * cần lấy 17 kết quả để lấy item 8 -> 15
        * và kiểm tra còn item thứ 17 hay không.
        *
        * Đây là pagination bước đầu.
        * Phase 7.3 sẽ đưa offset/cursor xuống AI Service.
        */
        int requiredLimit =
                ((safePage + 1) * safeSize) + 1;

        List<InteractionDataDTO> interactions =
                buildInteractions(userId);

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

        if (recommendations == null
                || recommendations.isEmpty()) {

                return new PersonalizedRecommendationPageDTO(
                        Collections.emptyList(),
                        safePage,
                        safeSize,
                        false
                );
        }

        int fromIndex = safePage * safeSize;

        /*
        * Người dùng yêu cầu page vượt quá
        * số lượng kết quả hiện có.
        */
        if (fromIndex >= recommendations.size()) {
                return new PersonalizedRecommendationPageDTO(
                        Collections.emptyList(),
                        safePage,
                        safeSize,
                        false
                );
        }

        int toIndex = Math.min(
                fromIndex + safeSize,
                recommendations.size()
        );

        boolean hasNext =
                recommendations.size() > toIndex;

        List<RecommendationItemDTO> currentPage =
                new ArrayList<>(
                        recommendations.subList(
                                fromIndex,
                                toIndex
                        )
                );

        List<RecommendationResponseDTO> content =
                mapRecommendationResponses(currentPage);

        return new PersonalizedRecommendationPageDTO(
                content,
                safePage,
                safeSize,
                hasNext
        );
    }

    public List<RecommendationResponseDTO> recommendSimilarServices(
                Integer serviceId,
                int page,
                int size
        ) {

        int safePage = Math.max(page, 0);

        int safeSize = Math.min(
                Math.max(size, 1),
                20
        );

        /*
        * Chỉ xin AI đúng lượng cần thiết.
        *
        * page=0,size=6 -> 7
        * page=1,size=6 -> 13
        */
        int requiredLimit =
                ((safePage + 1) * safeSize) + 1;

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
                return List.of();
        }

        int fromIndex = safePage * safeSize;

        if (fromIndex >= recommendations.size()) {
                return List.of();
        }

        int toIndex = Math.min(
                fromIndex + safeSize,
                recommendations.size()
        );

        List<RecommendationItemDTO> currentPage =
                new ArrayList<>(
                        recommendations.subList(
                                fromIndex,
                                toIndex
                        )
                );

        return mapRecommendationResponses(currentPage);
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

        // Lấy providerId của các dịch vụ được AI gợi ý
        List<Long> providerIds = recommendations.stream()
                .filter(item ->
                        item != null
                                && item.getServiceId() != null
                )
                .map(item ->
                        serviceMap.get(
                                item.getServiceId().longValue()
                        )
                )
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
                        if (provider == null) {
                        return null;
                        }

                        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
                        return null;
                        }

                        if (!Boolean.TRUE.equals(provider.getIsOpen())) {
                        return null;
                        }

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

                        if (provider != null) {
                                response.setProviderName(provider.getShopName());
                                response.setProviderAvatarUrl(provider.getAvatarUrl());
                                response.setProviderStatus(provider.getStatus());
                                response.setProviderOpen(provider.getIsOpen());

                                response.setProvinceCode(provider.getProvinceCode());
                                response.setCommuneCode(provider.getCommuneCode());
                                response.setAddressText(provider.getAddressText());
                        }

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