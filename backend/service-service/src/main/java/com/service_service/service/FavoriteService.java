package com.service_service.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;

import com.service_service.client.ProviderClient;
import com.service_service.client.RecommendationClient;
import com.service_service.dto.FavoriteRecommendationDTO;
import com.service_service.dto.FavoriteResponseDTO;
import com.service_service.dto.InteractionSignalRequestDTO;
import com.service_service.dto.ProviderInfoDTO;
import com.service_service.dto.ServicePackageResponseDTO;
import com.service_service.dto.ServiceResponseDTO;
import com.service_service.entity.Favorite;
import com.service_service.entity.FavoriteLog;
import com.service_service.enums.FavoriteAction;
import com.service_service.enums.FavoriteType;
import com.service_service.repository.FavoriteLogRepository;
import com.service_service.repository.FavoriteRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;

    private final FavoriteLogRepository favoriteLogRepository;

    /*
     * Favorite đã nằm trong SERVICE-SERVICE nên không dùng
     * Feign ServiceClient gọi lại chính SERVICE-SERVICE nữa.
     */
    private final ServiceManagementService serviceManagementService;

    private final ServicePackageService servicePackageService;

    /*
     * Provider vẫn là microservice riêng.
     */
    private final ProviderClient providerClient;

    /*
     * Giữ interaction signal sang Recommendation Service
     * để không thay đổi hành vi hiện tại.
     */
    private final RecommendationClient recommendationClient;

    public void addServiceFavorite(
            Long authId,
            Long serviceId
    ) {

        boolean exists =
                favoriteRepository
                        .existsByAuthIdAndTargetIdAndTargetType(
                                authId,
                                serviceId,
                                FavoriteType.SERVICE
                        );

        /*
         * Giữ nguyên hành vi cũ:
         * favorite trùng thì bỏ qua.
         */
        if (exists) {
            return;
        }

        /*
         * Trước đây:
         * Favorite Service Feign sang SERVICE-SERVICE.
         *
         * Bây giờ:
         * gọi trực tiếp ServiceManagementService.
         */
        ServiceResponseDTO serviceInfo =
                serviceManagementService.getById(serviceId);

        Favorite favorite =
                Favorite.builder()
                        .authId(authId)
                        .targetId(serviceId)
                        .targetType(FavoriteType.SERVICE)
                        .serviceId(serviceId)
                        .providerId(serviceInfo.getProviderId())
                        .build();

        favoriteRepository.save(favorite);

        saveLog(
                authId,
                serviceId,
                FavoriteType.SERVICE,
                serviceInfo.getProviderId(),
                serviceId,
                FavoriteAction.ADD
        );

        /*
         * Giữ nguyên signal FAVORITE.
         */
        sendFavoriteInteraction();
    }

    public void removeServiceFavorite(
            Long authId,
            Long serviceId
    ) {

        favoriteRepository
                .findByAuthIdAndTargetIdAndTargetType(
                        authId,
                        serviceId,
                        FavoriteType.SERVICE
                )
                .ifPresent(favorite -> {

                    favoriteRepository.delete(favorite);

                    /*
                     * Giữ nguyên logic cũ:
                     * providerId của REMOVE log đang là null.
                     */
                    saveLog(
                            authId,
                            serviceId,
                            FavoriteType.SERVICE,
                            null,
                            serviceId,
                            FavoriteAction.REMOVE
                    );
                });
    }

    public boolean isServiceFavorite(
            Long authId,
            Long serviceId
    ) {

        return favoriteRepository
                .existsByAuthIdAndTargetIdAndTargetType(
                        authId,
                        serviceId,
                        FavoriteType.SERVICE
                );
    }

    public List<FavoriteResponseDTO> getFavoriteServices(
            Long authId
    ) {

        return favoriteRepository
                .findByAuthIdAndTargetTypeOrderByCreatedAtDesc(
                        authId,
                        FavoriteType.SERVICE
                )
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    /**
     * API dùng bởi Recommendation Service.
     *
     * Contract giữ nguyên:
     * [
     *   { "serviceId": 1 },
     *   { "serviceId": 2 }
     * ]
     */
    public List<FavoriteRecommendationDTO>
            getFavoriteServicesForRecommendation(
                    Long authId
            ) {

        return favoriteRepository
                .findByAuthIdAndTargetTypeOrderByCreatedAtDesc(
                        authId,
                        FavoriteType.SERVICE
                )
                .stream()
                .map(favorite ->
                        FavoriteRecommendationDTO.builder()
                                .serviceId(
                                        favorite.getServiceId()
                                )
                                .build()
                )
                .toList();
    }

    private void saveLog(
            Long authId,
            Long targetId,
            FavoriteType targetType,
            Long providerId,
            Long serviceId,
            FavoriteAction action
    ) {

        FavoriteLog log =
                FavoriteLog.builder()
                        .authId(authId)
                        .targetId(targetId)
                        .targetType(targetType)
                        .providerId(providerId)
                        .serviceId(serviceId)
                        .action(action)
                        .build();

        favoriteLogRepository.save(log);
    }

    private FavoriteResponseDTO toResponseDTO(
            Favorite favorite
    ) {

        /*
         * Trước đây Feign:
         *
         * serviceClient.getServiceById(...)
         *
         * Bây giờ gọi trực tiếp.
         */
        ServiceResponseDTO serviceInfo =
                serviceManagementService.getById(
                        favorite.getServiceId()
                );

        Long providerId =
                favorite.getProviderId();

        if (providerId == null) {
            providerId =
                    serviceInfo.getProviderId();
        }

        /*
         * Provider vẫn bên PROVIDER-SERVICE.
         */
        ProviderInfoDTO providerInfo =
                providerClient.getProviderProfile(
                        providerId
                );

        /*
         * Trước đây Feign:
         *
         * serviceClient.getPackagesByService(...)
         *
         * Bây giờ gọi trực tiếp.
         */
        List<ServicePackageResponseDTO> packages =
                servicePackageService.getByServiceId(
                        favorite.getServiceId()
                );

        BigDecimal minPrice =
                packages.stream()
                        .map(
                                ServicePackageResponseDTO::getBasePrice
                        )
                        .filter(
                                price -> price != null
                        )
                        .min(BigDecimal::compareTo)
                        .orElse(null);

        Integer packageCount =
                packages.size();

        return FavoriteResponseDTO.builder()

                .favoriteId(
                        favorite.getFavoriteId()
                )

                .authId(
                        favorite.getAuthId()
                )

                .targetId(
                        favorite.getTargetId()
                )

                .targetType(
                        favorite.getTargetType()
                )

                .providerId(providerId)

                .serviceId(
                        favorite.getServiceId()
                )

                .serviceName(
                        serviceInfo.getName()
                )

                .serviceImageUrl(
                        serviceInfo.getImageUrl()
                )

                .shortDescription(
                        serviceInfo.getShortDescription()
                )

                .parentCategoryName(
                        serviceInfo.getParentCategoryName()
                )

                .categoryName(
                        serviceInfo.getCategoryName()
                )

                .providerName(
                        providerInfo.getShopName()
                )

                .providerAvatar(
                        providerInfo.getAvatarUrl()
                )
                .minPrice(minPrice)

                .packageCount(packageCount)

                // ===== THỐNG KÊ DỊCH VỤ =====
                // Dùng trực tiếp thống kê đã có từ Service-Service.

                .bookingCount(
                        serviceInfo.getBookingCount()
                )

                .ratingCount(
                        serviceInfo.getRatingCount()
                )

                .ratingAvg(
                        serviceInfo.getRatingAvg()
                )

                .createdAt(
                        favorite.getCreatedAt()
                )


                .build();
    }

    private void sendFavoriteInteraction() {

        try {

            InteractionSignalRequestDTO request =
                    InteractionSignalRequestDTO.builder()
                            .source("FAVORITE")
                            .count(1)
                            .build();

            String response =
                    recommendationClient
                            .sendInteraction(request);

            log.info(
                    "Đã gửi FAVORITE interaction sang Recommendation Service: {}",
                    response
            );

        } catch (Exception exception) {

            /*
             * Giữ nguyên nguyên tắc cũ:
             *
             * Recommendation chết
             * không được làm Favorite thất bại.
             */
            log.warn(
                    "Không gửi được FAVORITE interaction: {}",
                    exception.getMessage()
            );
        }
    }
}