package com.recommendation_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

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

    /*
     * =====================================================
     * RECORD SERVICE VIEW
     * =====================================================
     */

    @Transactional
    public RecordViewResponseDTO recordView(
            Long userId,
            Long serviceId
    ) {

        /*
         * =================================================
         * VALIDATE REQUEST
         * =================================================
         */

        if (
            userId == null ||
            serviceId == null
        ) {
            return new RecordViewResponseDTO(
                    false,
                    "Thiếu userId hoặc serviceId"
            );
        }

        /*
         * =================================================
         * CHECK VIEW COOLDOWN
         * =================================================
         */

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

        /*
         * =================================================
         * SAVE SERVICE VIEW
         * =================================================
         */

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
         * =================================================
         * REGISTER INTERACTION AFTER COMMIT
         * =================================================
         */

        registerInteractionAfterCommit();

        return new RecordViewResponseDTO(
                true,
                "Đã ghi nhận lượt xem"
        );
    }

    /*
     * =====================================================
     * AFTER COMMIT INTERACTION
     * =====================================================
     *
     * Chỉ tăng pendingInteractions khi Transaction
     * lưu lịch sử xem đã commit thành công.
     *
     * Nếu Transaction rollback, không tăng bộ đếm.
     */

    private void registerInteractionAfterCommit() {

        TransactionSynchronizationManager
                .registerSynchronization(
                        new TransactionSynchronization() {

                            @Override
                            public void afterCommit() {

                                retrainManager
                                        .markInteraction();
                            }
                        }
                );
    }
}