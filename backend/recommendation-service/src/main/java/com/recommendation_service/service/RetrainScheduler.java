package com.recommendation_service.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RetrainScheduler {

    private final RetrainManager retrainManager;

    /**
     * Kiểm tra định kỳ xem hệ thống đã đủ điều kiện retrain chưa.
     * Mặc định mỗi 60 giây kiểm tra một lần.
     */
    @Scheduled(
            fixedDelayString =
                    "${recommendation.retrain.check-interval-ms:60000}"
    )
    public void checkRetrainCondition() {

        if (!retrainManager.shouldRetrain()) {
            return;
        }

        System.out.println(
                "Auto retrain triggered | pendingInteractions="
                        + retrainManager.getPendingInteractions()
        );

        retrainManager.checkAndRetrain();
    }
}