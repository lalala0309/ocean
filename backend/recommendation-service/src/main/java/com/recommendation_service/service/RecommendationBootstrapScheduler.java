package com.recommendation_service.service;

import lombok.RequiredArgsConstructor;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RecommendationBootstrapScheduler {

    private final RetrainManager retrainManager;


    // =====================================================
    // TỰ ĐỘNG KHỞI TẠO VÀ ĐỒNG BỘ MODEL
    // =====================================================

    @Scheduled(

            initialDelayString =
                    "${recommendation.bootstrap.initial-delay-ms:10000}",

            fixedDelayString =
                    "${recommendation.bootstrap.check-interval-ms:300000}"
    )
    public void synchronizeModel() {

        retrainManager.synchronizeModel();
    }
}