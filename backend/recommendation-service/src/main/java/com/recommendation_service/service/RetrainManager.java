package com.recommendation_service.service;

import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RetrainManager {

    private static final int INTERACTION_THRESHOLD = 100;

    private final RecommendationService recommendationService;

    private volatile boolean training = false;

    private long lastTrainingTime = 0L;

    private int pendingInteractions = 0;

    public synchronized void markInteraction() {
        pendingInteractions++;
    }

    public synchronized void markInteractions(int count) {
        if (count <= 0) {
            return;
        }

        pendingInteractions += count;
    }

    public synchronized boolean shouldRetrain() {
        return !training
                && pendingInteractions >= INTERACTION_THRESHOLD;
    }

    public void checkAndRetrain() {
        synchronized (this) {
            if (!shouldRetrain()) {
                return;
            }

            training = true;
        }

        try {
            recommendationService.trainFromOceanData();

            synchronized (this) {
                pendingInteractions = 0;
                lastTrainingTime = System.currentTimeMillis();
            }

            System.out.println(
                    "AI retrain completed successfully"
            );

        } catch (Exception exception) {
            System.err.println(
                    "AI retrain failed: "
                            + exception.getMessage()
            );

        } finally {
            training = false;
        }
    }

    public boolean isTraining() {
        return training;
    }

    public synchronized int getPendingInteractions() {
        return pendingInteractions;
    }

    public synchronized long getLastTrainingTime() {
        return lastTrainingTime;
    }
}