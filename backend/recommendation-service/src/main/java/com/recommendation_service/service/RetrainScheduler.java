package com.recommendation_service.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RetrainScheduler {

    private final RetrainManager retrainManager;

    /*
     * =====================================================
     * AUTOMATIC RETRAIN SCHEDULER
     * =====================================================
     *
     * Kiểm tra định kỳ điều kiện huấn luyện lại.
     *
     * RetrainManager chịu trách nhiệm:
     * - Kiểm tra số lượng tương tác.
     * - Kiểm tra trạng thái training.
     * - Ngăn huấn luyện đồng thời.
     * - Bảo toàn bộ đếm tương tác.
     */

    @Scheduled(
            fixedDelayString =
                    "${recommendation.retrain.check-interval-ms:60000}"
    )
    public void checkRetrainCondition() {

        retrainManager.checkAndRetrain();
    }
}