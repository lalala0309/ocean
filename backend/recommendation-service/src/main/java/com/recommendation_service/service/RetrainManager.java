
package com.recommendation_service.service;

import com.recommendation_service.client.AIRecommendationClient;

import com.recommendation_service.dto.AIModelStatusDTO;
import com.recommendation_service.dto.ServiceDataDTO;

import com.recommendation_service.util.TrainingFingerprint;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class RetrainManager {

    private final RecommendationService recommendationService;

    private final AIRecommendationClient aiRecommendationClient;


    // =====================================================
    // TRẠNG THÁI HUẤN LUYỆN
    // =====================================================

    private boolean training = false;

    private long lastTrainingTime = 0L;

    private int pendingInteractions = 0;

    private String lastFingerprint = null;

    private Integer lastModelVersion = null;

    private String lastModelTrainedAt = null;


    // =====================================================
    // GHI NHẬN TƯƠNG TÁC
    // =====================================================

    public synchronized void markInteraction() {

        pendingInteractions++;
    }


    public synchronized void markInteractions(
            int count
    ) {

        if (count > 0) {

            pendingInteractions += count;
        }
    }


    // =====================================================
    // KHỞI TẠO VÀ KIỂM TRA MODEL
    // =====================================================

    public void initializeModelIfMissing() {

        synchronizeModel();
    }


    // =====================================================
    // KIỂM TRA VÀ HUẤN LUYỆN LẠI
    // =====================================================

    public void checkAndRetrain() {

        synchronizeModel();
    }


    // =====================================================
    // ĐỒNG BỘ MODEL VỚI DỮ LIỆU OCEAN
    // =====================================================

    public void synchronizeModel() {

        final int interactionsToProcess;

        synchronized (this) {

            if (training) {

                return;
            }

            training = true;

            interactionsToProcess =
                    pendingInteractions;
        }

        try {

            // =============================================
            // 1. KIỂM TRA TRẠNG THÁI AI
            // =============================================

            AIModelStatusDTO status =
                    aiRecommendationClient.getModelStatus();

            if (status == null) {

                throw new IllegalStateException(
                        "Không nhận được trạng thái AI"
                );
            }


            // =============================================
            // 2. LẤY DỮ LIỆU HIỆN TẠI
            // =============================================

            List<ServiceDataDTO> services =
                    recommendationService.loadTrainingData();

            if (services == null || services.isEmpty()) {

                log.warn(
                        "Ocean training data is empty"
                );

                return;
            }


            // =============================================
            // 3. TÍNH FINGERPRINT
            // =============================================

            String currentFingerprint =
                    TrainingFingerprint.calculate(
                            services
                    );


            // =============================================
            // 4. KIỂM TRA MODEL
            // =============================================

            boolean modelMissing =
                    !status.isTrained();

            boolean serviceCountChanged =
                    status.getTotalServices()
                            != services.size();

            boolean fingerprintUnknown =
                    lastFingerprint == null;

            boolean dataChanged =
                    !currentFingerprint.equals(
                            lastFingerprint
                    );

            boolean modelReplaced =
                    lastModelVersion != null
                            && (
                                lastModelVersion
                                        != status.getModelVersion()
                                || !java.util.Objects.equals(
                                        lastModelTrainedAt,
                                        status.getTrainedAt()
                                )
                            );

            boolean needTraining =
                    modelMissing
                            || serviceCountChanged
                            || fingerprintUnknown
                            || dataChanged
                            || modelReplaced;


            // =============================================
            // 5. KHÔNG THAY ĐỔI THÌ KHÔNG HUẤN LUYỆN
            // =============================================

            if (!needTraining) {

                synchronized (this) {

                    pendingInteractions = Math.max(
                            0,
                            pendingInteractions
                                    - interactionsToProcess
                    );
                }

                log.debug(
                        "AI model is up to date | services={}",
                        services.size()
                );

                return;
            }


            // =============================================
            // 6. HUẤN LUYỆN MODEL
            // =============================================

            log.info(
                    "AI synchronization started | oldServices={} | currentServices={} | modelMissing={} | dataChanged={}",

                    status.getTotalServices(),

                    services.size(),

                    modelMissing,

                    dataChanged
            );

            long startedAt =
                    System.nanoTime();

            String result =
                    recommendationService.trainWithData(
                            services
                    );


            // =============================================
            // 7. KIỂM TRA KẾT QUẢ HUẤN LUYỆN
            // =============================================

            AIModelStatusDTO updatedStatus =
                    aiRecommendationClient.getModelStatus();

            if (
                    updatedStatus == null
                    || !updatedStatus.isTrained()
                    || updatedStatus.getTotalServices()
                            != services.size()
            ) {

                throw new IllegalStateException(
                        "Model AI chưa đồng bộ thành công"
                );
            }


            // =============================================
            // 8. CẬP NHẬT TRẠNG THÁI
            // =============================================

            synchronized (this) {

                lastFingerprint =
                        currentFingerprint;

                lastModelVersion =
                        updatedStatus.getModelVersion();

                lastModelTrainedAt =
                        updatedStatus.getTrainedAt();

                lastTrainingTime =
                        System.currentTimeMillis();

                pendingInteractions = Math.max(
                        0,
                        pendingInteractions
                                - interactionsToProcess
                );
            }

            long elapsedMs =
                    (System.nanoTime() - startedAt)
                            / 1_000_000;

            log.info(
                    "AI synchronization completed | services={} | elapsed={}ms | result={}",

                    services.size(),

                    elapsedMs,

                    result
            );

        } catch (Exception exception) {

            log.warn(
                    "AI synchronization failed. Will retry: {}",

                    exception.getMessage(),

                    exception
            );

        } finally {

            synchronized (this) {

                training = false;
            }
        }
    }


    // =====================================================
    // TRẠNG THÁI PHỤC VỤ API HIỆN TẠI
    // =====================================================

    public synchronized boolean shouldRetrain() {

        return !training
                && lastFingerprint == null;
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
