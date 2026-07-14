package com.favorite_service.service;

import java.util.List;
import java.math.BigDecimal;

import org.springframework.stereotype.Service;

import com.favorite_service.dto.ServicePackageInfoDTO;
import com.favorite_service.client.ServiceClient;
import com.favorite_service.dto.ServiceInfoDTO;
import com.favorite_service.client.ProviderClient;
import com.favorite_service.dto.ProviderInfoDTO;
import com.favorite_service.client.RecommendationClient;
import com.favorite_service.dto.InteractionSignalRequestDTO;
import com.favorite_service.dto.FavoriteResponseDTO;
import com.favorite_service.dto.FavoriteRecommendationDTO;
import com.favorite_service.entity.Favorite;
import com.favorite_service.entity.FavoriteLog;
import com.favorite_service.enums.FavoriteAction;
import com.favorite_service.enums.FavoriteType;
import com.favorite_service.repository.FavoriteLogRepository;
import com.favorite_service.repository.FavoriteRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final FavoriteLogRepository favoriteLogRepository;
    private final ServiceClient serviceClient;
    private final ProviderClient providerClient;
    private final RecommendationClient recommendationClient;

    public void addServiceFavorite(Long authId, Long serviceId) {
        boolean exists = favoriteRepository.existsByAuthIdAndTargetIdAndTargetType(
                authId,
                serviceId,
                FavoriteType.SERVICE
        );

        if (exists) {
            return;
        }

        ServiceInfoDTO serviceInfo =
                serviceClient.getServiceById(serviceId);

        Favorite favorite = Favorite.builder()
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

        sendFavoriteInteraction();
    }

    public void removeServiceFavorite(Long authId, Long serviceId) {
        favoriteRepository
                .findByAuthIdAndTargetIdAndTargetType(
                        authId,
                        serviceId,
                        FavoriteType.SERVICE
                )
                .ifPresent(favorite -> {
                    favoriteRepository.delete(favorite);
                    saveLog(authId, serviceId, FavoriteType.SERVICE, null, serviceId, FavoriteAction.REMOVE);
                });
    }

    public boolean isServiceFavorite(Long authId, Long serviceId) {
        return favoriteRepository.existsByAuthIdAndTargetIdAndTargetType(
                authId,
                serviceId,
                FavoriteType.SERVICE
        );
    }

    public List<FavoriteResponseDTO> getFavoriteServices(Long authId) {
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
         * Lấy danh sách dịch vụ người dùng đã yêu thích
         * để phục vụ Personalized Recommendation.
         */
    public List<FavoriteRecommendationDTO>
                getFavoriteServicesForRecommendation(Long authId) {

        return favoriteRepository
                .findByAuthIdAndTargetTypeOrderByCreatedAtDesc(
                        authId,
                        FavoriteType.SERVICE
                )
                .stream()
                .map(favorite ->
                        FavoriteRecommendationDTO.builder()
                                .serviceId(favorite.getServiceId())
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
        FavoriteLog log = FavoriteLog.builder()
                .authId(authId)
                .targetId(targetId)
                .targetType(targetType)
                .providerId(providerId)
                .serviceId(serviceId)
                .action(action)
                .build();

        favoriteLogRepository.save(log);
    }

    private FavoriteResponseDTO toResponseDTO(Favorite favorite) {

        ServiceInfoDTO serviceInfo = serviceClient.getServiceById(favorite.getServiceId());

        Long providerId = favorite.getProviderId();

        if (providerId == null) {
                providerId = serviceInfo.getProviderId();
        }

        ProviderInfoDTO providerInfo = providerClient.getProviderProfile(providerId);

        List<ServicePackageInfoDTO> packages =
                serviceClient.getPackagesByService(favorite.getServiceId());

        BigDecimal minPrice = packages.stream()
                .map(ServicePackageInfoDTO::getBasePrice)
                .filter(price -> price != null)
                .min(BigDecimal::compareTo)
                .orElse(null);

        Integer packageCount = packages.size();

        return FavoriteResponseDTO.builder()
                .favoriteId(favorite.getFavoriteId())
                .authId(favorite.getAuthId())
                .targetId(favorite.getTargetId())
                .targetType(favorite.getTargetType())

                .providerId(providerId)
                .serviceId(favorite.getServiceId())

                .serviceName(serviceInfo.getName())
                .serviceImageUrl(serviceInfo.getImageUrl())
                .shortDescription(serviceInfo.getShortDescription())

                .parentCategoryName(serviceInfo.getParentCategoryName())
                .categoryName(serviceInfo.getCategoryName())

                .providerName(providerInfo.getShopName())
                .providerAvatar(providerInfo.getAvatarUrl())

                .minPrice(minPrice)
                .packageCount(packageCount)

                .createdAt(favorite.getCreatedAt())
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
                                recommendationClient.sendInteraction(request);

                        log.info(
                                "Đã gửi FAVORITE interaction sang Recommendation Service: {}",
                                response
                        );

                } catch (Exception exception) {
                        /*
                        * Recommendation Service lỗi hoặc đang tắt
                        * thì thao tác yêu thích vẫn được giữ thành công.
                        */
                        log.warn(
                                "Không gửi được FAVORITE interaction: {}",
                                exception.getMessage()
                        );
                }
    }
}