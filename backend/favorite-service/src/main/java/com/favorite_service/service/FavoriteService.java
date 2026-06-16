package com.favorite_service.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.favorite_service.dto.FavoriteResponseDTO;
import com.favorite_service.entity.Favorite;
import com.favorite_service.entity.FavoriteLog;
import com.favorite_service.enums.FavoriteAction;
import com.favorite_service.enums.FavoriteType;
import com.favorite_service.repository.FavoriteLogRepository;
import com.favorite_service.repository.FavoriteRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final FavoriteLogRepository favoriteLogRepository;

    public void addServiceFavorite(Long authId, Long serviceId) {
        boolean exists = favoriteRepository.existsByAuthIdAndTargetIdAndTargetType(
                authId,
                serviceId,
                FavoriteType.SERVICE
        );

        if (exists) {
            return;
        }

        Favorite favorite = Favorite.builder()
                .authId(authId)
                .targetId(serviceId)
                .targetType(FavoriteType.SERVICE)
                .serviceId(serviceId)
                .providerId(null)
                .build();

        favoriteRepository.save(favorite);

        saveLog(authId, serviceId, FavoriteType.SERVICE, null, serviceId, FavoriteAction.ADD);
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
        return FavoriteResponseDTO.builder()
                .favoriteId(favorite.getFavoriteId())
                .authId(favorite.getAuthId())
                .targetId(favorite.getTargetId())
                .targetType(favorite.getTargetType())
                .providerId(favorite.getProviderId())
                .serviceId(favorite.getServiceId())
                .createdAt(favorite.getCreatedAt())
                .build();
    }
}