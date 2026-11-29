
package com.recommendation_service.service;

import lombok.RequiredArgsConstructor;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RecommendationBootstrapScheduler {

    private final RetrainManager retrainManager;

    /**
     * Tự động kiểm tra mô hình AI.
     *
     * Nếu chưa có mô hình:
     * - Lấy dữ liệu thật từ Ocean.
     * - Huấn luyện lần đầu.
     *
     * Nếu đã có mô hình:
     * - Không huấn luyện lại.
     *
     * Nếu Python hoặc service khác chưa sẵn sàng:
     * - Tự thử lại ở lần kiểm tra tiếp theo.
     */
    @Scheduled(
            initialDelayString =
                    "${recommendation.bootstrap.initial-delay-ms:10000}",
            fixedDelayString =
                    "${recommendation.bootstrap.check-interval-ms:60000}"
    )
    public void initializeModelIfMissing() {

        retrainManager.initializeModelIfMissing();
    }
}