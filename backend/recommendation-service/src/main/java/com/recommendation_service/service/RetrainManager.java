
package com.recommendation_service.service;

import com.recommendation_service.client.AIRecommendationClient;
import com.recommendation_service.dto.AIModelStatusDTO;

import lombok.RequiredArgsConstructor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RetrainManager {

    private static final Logger log =
            LoggerFactory.getLogger(RetrainManager.class);

    private static final int INTERACTION_THRESHOLD = 20;

    private final RecommendationService recommendationService;
    private final AIRecommendationClient aiRecommendationClient;

    private boolean training = false;

    private long lastTrainingTime = 0L;

    private int pendingInteractions = 0;

    /**
     * Ghi nhận một tương tác hợp lệ.
     */
    public synchronized void markInteraction() {
        pendingInteractions++;
    }

    /**
     * Ghi nhận nhiều tương tác hợp lệ.
     */
    public synchronized void markInteractions(int count) {
        if (count <= 0) {
            return;
        }

        pendingInteractions += count;
    }

    /**
     * Kiểm tra điều kiện huấn luyện lại.
     */
    public synchronized boolean shouldRetrain() {
        return !training
                && pendingInteractions >= INTERACTION_THRESHOLD;
    }

    /**
     * Tự khởi tạo mô hình lần đầu.
     *
     * Không yêu cầu đủ 20 tương tác.
     * Nếu mô hình đã tồn tại thì không huấn luyện.
     *
     * Sử dụng chung khóa với retrain để ngăn
     * hai quá trình huấn luyện chạy đồng thời.
     */
    public void initializeModelIfMissing() {

        synchronized (this) {
            if (training) {
                return;
            }

            training = true;
        }

        try {
            AIModelStatusDTO status =
                    aiRecommendationClient.getModelStatus();

            if (status != null && status.isTrained()) {
                return;
            }

            log.info(
                    "AI model not found. Starting initial training..."
            );

            String result =
                    recommendationService.trainFromOceanData();

            synchronized (this) {
                lastTrainingTime = System.currentTimeMillis();
            }

            log.info(
                    "Initial AI training completed: {}",
                    result
            );

        } catch (Exception exception) {
            log.warn(
                    "Initial AI training failed. Will retry: {}",
                    exception.getMessage()
            );

        } finally {
            synchronized (this) {
                training = false;
            }
        }
    }

    /*
    * =========================================================
    * CHECK AND RETRAIN AI MODEL
    * =========================================================
    *
    * Chỉ huấn luyện khi đạt đủ số lượng tương tác.
    *
    * Bảo toàn các tương tác mới phát sinh
    * trong quá trình huấn luyện.
    */

    public void checkAndRetrain() {

        final int interactionsToProcess;

        /*
        * =====================================================
        * CHECK RETRAIN CONDITION
        * =====================================================
        */

        synchronized (this) {

            if (
                training ||
                pendingInteractions < INTERACTION_THRESHOLD
            ) {
                return;
            }

            training = true;

            interactionsToProcess =
                    pendingInteractions;
        }

        /*
        * =====================================================
        * EXECUTE TRAINING
        * =====================================================
        */

        try {

            log.info(
                    "AI retrain started | interactions={}",
                    interactionsToProcess
            );

            long startedAt =
                    System.nanoTime();

            String result =
                    recommendationService
                            .trainFromOceanData();

            long elapsedMs =
                    (System.nanoTime() - startedAt)
                            / 1_000_000;

            final int remainingInteractions;

            /*
            * =================================================
            * UPDATE RETRAIN STATE
            * =================================================
            */

            synchronized (this) {

                pendingInteractions = Math.max(
                        0,
                        pendingInteractions
                                - interactionsToProcess
                );

                lastTrainingTime =
                        System.currentTimeMillis();

                remainingInteractions =
                        pendingInteractions;
            }

            /*
            * =================================================
            * RETRAIN SUMMARY
            * =================================================
            */

            log.info(
                    "AI retrain completed | processed={} | pending={} | elapsed={}ms | result={}",
                    interactionsToProcess,
                    remainingInteractions,
                    elapsedMs,
                    result
            );

        } catch (Exception exception) {

            log.error(
                    "AI retrain failed. Pending interactions preserved.",
                    exception
            );

        } finally {

            synchronized (this) {

                training = false;
            }
        }
    }

    public synchronized boolean isTraining() {
        return training;
    }

    public synchronized int getPendingInteractions() {
        return pendingInteractions;
    }

    public synchronized long getLastTrainingTime() {
        return lastTrainingTime;
    }
}
