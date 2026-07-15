package com.recommendation_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.recommendation_service.dto.RecordViewResponseDTO;
import com.recommendation_service.entity.ServiceView;
import com.recommendation_service.repository.ServiceViewRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServiceViewService {

    private static final long VIEW_COOLDOWN_MINUTES = 5;

    private final ServiceViewRepository serviceViewRepository;

    private final RetrainManager retrainManager;

    @Transactional
    public RecordViewResponseDTO recordView(
            Long userId,
            Long serviceId
    ) {
        if (
            userId == null ||
            serviceId == null
        ) {
            return new RecordViewResponseDTO(
                    false,
                    "Thiếu userId hoặc serviceId"
            );
        }

        LocalDateTime now =
                LocalDateTime.now();

        LocalDateTime cooldownTime =
                now.minusMinutes(
                        VIEW_COOLDOWN_MINUTES
                );

        boolean recentlyViewed =
                serviceViewRepository
                        .existsByUserIdAndServiceIdAndViewedAtAfter(
                                userId,
                                serviceId,
                                cooldownTime
                        );

        if (recentlyViewed) {
            return new RecordViewResponseDTO(
                    false,
                    "Lượt xem đã được ghi nhận trong 30 phút gần đây"
            );
        }

        ServiceView serviceView =
                ServiceView.builder()
                        .userId(userId)
                        .serviceId(serviceId)
                        .viewedAt(now)
                        .build();

        serviceViewRepository.save(
                serviceView
        );

        /*
         * Chỉ tăng pendingInteractions
         * khi View thực sự được lưu.
         */
        retrainManager.markInteraction();

        return new RecordViewResponseDTO(
                true,
                "Đã ghi nhận lượt xem"
        );
    }
}