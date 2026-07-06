package com.moderation_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.moderation_service.client.AiModerationClient;
import com.moderation_service.dto.ai.AiImageScanRequestDTO;
import com.moderation_service.dto.ai.AiImageScanResponseDTO;
import com.moderation_service.dto.ai.AiTextScanRequestDTO;
import com.moderation_service.dto.ai.AiTextScanResponseDTO;
import com.moderation_service.dto.review.ReviewModerationRequestDTO;
import com.moderation_service.dto.review.ReviewModerationResponseDTO;
import com.moderation_service.dto.review.ReviewReplyModerationRequestDTO;
import com.moderation_service.entity.BlockedContent;
import com.moderation_service.entity.ImageScanResult;
import com.moderation_service.entity.ModerationLog;
import com.moderation_service.entity.TextScanResult;
import com.moderation_service.enums.ActionTaken;
import com.moderation_service.enums.BlockLevel;
import com.moderation_service.enums.ContentType;
import com.moderation_service.enums.ModerationLogStatus;
import com.moderation_service.enums.SourceType;
import com.moderation_service.repository.BlockedContentRepository;
import com.moderation_service.repository.ImageScanResultRepository;
import com.moderation_service.repository.ModerationLogRepository;
import com.moderation_service.repository.TextScanResultRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ModerationReviewService {

    private final AiModerationClient aiModerationClient;

    private final ModerationLogRepository moderationLogRepository;
    private final TextScanResultRepository textScanResultRepository;
    private final ImageScanResultRepository imageScanResultRepository;
    private final BlockedContentRepository blockedContentRepository;

    @Transactional
    public ReviewModerationResponseDTO moderateReview(ReviewModerationRequestDTO request) {
        BigDecimal toxicityScore = BigDecimal.ZERO;
        BigDecimal spamScore = BigDecimal.ZERO;
        BigDecimal hateSpeechScore = BigDecimal.ZERO;
        BigDecimal maxViolenceScore = BigDecimal.ZERO;
        BigDecimal maxBloodScore = BigDecimal.ZERO;
        BigDecimal maxGoreScore = BigDecimal.ZERO;
        BigDecimal maxDeadBodyScore = BigDecimal.ZERO;
        BigDecimal maxWeaponScore = BigDecimal.ZERO;
        BigDecimal maxHorrorScore = BigDecimal.ZERO;
        BigDecimal maxAdultScore = BigDecimal.ZERO;

        BigDecimal confidenceScore = BigDecimal.ZERO;

        boolean finalSafe = true;
        String finalDecision = "SAFE";
        Long mainLogId = null;

        if (request.getComment() != null && !request.getComment().isBlank()) {
            ModerationLog textLog = createLog(
                    SourceType.REVIEW,
                    request.getReviewId(),
                    request.getUserId(),
                    ContentType.TEXT);

            mainLogId = textLog.getLogId();

            try {
                AiTextScanResponseDTO textResult = aiModerationClient.scanText(
                        AiTextScanRequestDTO.builder()
                                .text(request.getComment())
                                .build());

                toxicityScore = safe(textResult.getToxicityScore());
                spamScore = safe(textResult.getSpamScore());
                hateSpeechScore = safe(textResult.getHateSpeechScore());

                BigDecimal textConfidence = safe(textResult.getConfidenceScore());
                confidenceScore = confidenceScore.max(textConfidence);

                textScanResultRepository.save(
                        TextScanResult.builder()
                                .log(textLog)
                                .isSafe(Boolean.TRUE.equals(textResult.getIsSafe()))
                                .toxicityScore(toxicityScore)
                                .spamScore(spamScore)
                                .hateSpeechScore(hateSpeechScore)
                                .detectedLanguage(textResult.getDetectedLanguage())
                                .reason(textResult.getReason())
                                .build());

                finishLog(textLog, ModerationLogStatus.PROCESSED);

                if (!Boolean.TRUE.equals(textResult.getIsSafe())) {
                    finalSafe = false;
                    finalDecision = normalizeDecision(textResult.getDecision());
                }

            } catch (Exception e) {
                finishLog(textLog, ModerationLogStatus.FAILED);
                finalSafe = false;
                finalDecision = "REVIEW_REQUIRED";
            }
        }

        List<String> imageUrls = request.getImageUrls();

        if (imageUrls != null && !imageUrls.isEmpty()) {
            for (String imageUrl : imageUrls) {
                ModerationLog imageLog = createLog(
                        SourceType.IMAGE,
                        request.getReviewId(),
                        request.getUserId(),
                        ContentType.IMAGE);

                if (mainLogId == null) {
                    mainLogId = imageLog.getLogId();
                }

                try {
                    AiImageScanResponseDTO imageResult = aiModerationClient.scanImage(
                            AiImageScanRequestDTO.builder()
                                    .imageUrl(imageUrl)
                                    .build());

                    BigDecimal violence = safe(imageResult.getViolenceScore());
                    BigDecimal blood = safe(imageResult.getBloodScore());
                    BigDecimal gore = safe(imageResult.getGoreScore());
                    BigDecimal deadBody = safe(imageResult.getDeadBodyScore());
                    BigDecimal weapon = safe(imageResult.getWeaponScore());
                    BigDecimal horror = safe(imageResult.getHorrorScore());
                    BigDecimal adult = safe(imageResult.getAdultContentScore());

                    BigDecimal imageConfidence = safe(imageResult.getConfidenceScore());

                    maxViolenceScore = maxViolenceScore.max(violence);
                    maxAdultScore = maxAdultScore.max(adult);
                    maxGoreScore = maxGoreScore.max(gore);
                    confidenceScore = confidenceScore.max(imageConfidence);

                    imageScanResultRepository.save(
                            ImageScanResult.builder()
                                    .log(imageLog)
                                    .isSafe(Boolean.TRUE.equals(imageResult.getIsSafe()))

                                    .violenceScore(violence)
                                    .bloodScore(blood)
                                    .goreScore(gore)
                                    .deadBodyScore(deadBody)
                                    .weaponScore(weapon)
                                    .horrorScore(horror)

                                    .adultContentScore(adult)
                                    .nudityDetected(Boolean.TRUE.equals(imageResult.getNudityDetected()))

                                    .objectDetected(imageResult.getObjectDetected())
                                    .confidenceScore(imageConfidence)
                                    .build());

                    finishLog(imageLog, ModerationLogStatus.PROCESSED);

                    if (!Boolean.TRUE.equals(imageResult.getIsSafe())) {
                        finalSafe = false;
                        finalDecision = normalizeDecision(imageResult.getDecision());

                        saveBlockedContent(
                                SourceType.IMAGE,
                                request.getReviewId(),
                                request.getUserId(),
                                "Image violated moderation policy: " + imageResult.getDecision());
                    }

                } catch (Exception e) {
                    finishLog(imageLog, ModerationLogStatus.FAILED);
                    finalSafe = false;
                    finalDecision = "REVIEW_REQUIRED";
                }
            }
        }

        if (!finalSafe) {
            saveBlockedContent(
                    SourceType.REVIEW,
                    request.getReviewId(),
                    request.getUserId(),
                    "Review violated moderation policy: " + finalDecision);
        }

        return ReviewModerationResponseDTO.builder()
                .isSafe(finalSafe)
                .decision(finalDecision)
                .moderationLogId(mainLogId)

                .toxicityScore(toxicityScore)
                .spamScore(spamScore)
                .hateSpeechScore(hateSpeechScore)

                .violenceScore(maxViolenceScore)
                .bloodScore(maxBloodScore)
                .goreScore(maxGoreScore)
                .deadBodyScore(maxDeadBodyScore)
                .weaponScore(maxWeaponScore)
                .horrorScore(maxHorrorScore)

                .adultContentScore(maxAdultScore)

                .confidenceScore(confidenceScore)
                .build();
    }

    private ModerationLog createLog(
            SourceType sourceType,
            Long sourceId,
            Long userId,
            ContentType contentType) {
        return moderationLogRepository.save(
                ModerationLog.builder()
                        .sourceType(sourceType)
                        .sourceId(sourceId)
                        .userId(userId)
                        .contentType(contentType)
                        .status(ModerationLogStatus.PENDING)
                        .build());
    }

    private void finishLog(ModerationLog log, ModerationLogStatus status) {
        log.setStatus(status);
        log.setProcessedAt(LocalDateTime.now());
        moderationLogRepository.save(log);
    }

    private void saveBlockedContent(
            SourceType sourceType,
            Long sourceId,
            Long userId,
            String reason) {
        if (blockedContentRepository.existsBySourceTypeAndSourceId(sourceType, sourceId)) {
            return;
        }

        blockedContentRepository.save(
                BlockedContent.builder()
                        .sourceType(sourceType)
                        .sourceId(sourceId)
                        .userId(userId)
                        .reason(reason)
                        .blockLevel(BlockLevel.SOFT)
                        .actionTaken(ActionTaken.HIDE)
                        .build());
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String normalizeDecision(String decision) {
        if (decision == null || decision.isBlank()) {
            return "REVIEW_REQUIRED";
        }

        String upper = decision.toUpperCase();

        if (upper.equals("SAFE"))
            return "SAFE";
        if (upper.equals("FLAGGED"))
            return "FLAGGED";
        if (upper.equals("BLOCKED"))
            return "BLOCKED";
        if (upper.equals("REVIEW_REQUIRED"))
            return "REVIEW_REQUIRED";

        return "REVIEW_REQUIRED";
    }

    @Transactional
    public ReviewModerationResponseDTO moderateReviewReply(ReviewReplyModerationRequestDTO request) {
        BigDecimal toxicityScore = BigDecimal.ZERO;
        BigDecimal spamScore = BigDecimal.ZERO;
        BigDecimal hateSpeechScore = BigDecimal.ZERO;
        BigDecimal confidenceScore = BigDecimal.ZERO;

        boolean finalSafe = true;
        String finalDecision = "SAFE";

        if (request.getReplyContent() == null || request.getReplyContent().isBlank()) {
            return ReviewModerationResponseDTO.builder()
                    .isSafe(true)
                    .decision("SAFE")
                    .toxicityScore(toxicityScore)
                    .spamScore(spamScore)
                    .hateSpeechScore(hateSpeechScore)
                    .confidenceScore(confidenceScore)
                    .build();
        }

        ModerationLog textLog = createLog(
                SourceType.REVIEW,
                request.getReviewId(),
                request.getProviderId(),
                ContentType.TEXT);

        try {
            AiTextScanResponseDTO textResult = aiModerationClient.scanText(
                    AiTextScanRequestDTO.builder()
                            .text(request.getReplyContent())
                            .build());

            toxicityScore = safe(textResult.getToxicityScore());
            spamScore = safe(textResult.getSpamScore());
            hateSpeechScore = safe(textResult.getHateSpeechScore());
            confidenceScore = safe(textResult.getConfidenceScore());

            textScanResultRepository.save(
                    TextScanResult.builder()
                            .log(textLog)
                            .isSafe(Boolean.TRUE.equals(textResult.getIsSafe()))
                            .toxicityScore(toxicityScore)
                            .spamScore(spamScore)
                            .hateSpeechScore(hateSpeechScore)
                            .detectedLanguage(textResult.getDetectedLanguage())
                            .reason(textResult.getReason())
                            .build());

            finishLog(textLog, ModerationLogStatus.PROCESSED);

            if (!Boolean.TRUE.equals(textResult.getIsSafe())) {
                finalSafe = false;
                finalDecision = normalizeDecision(textResult.getDecision());

                saveBlockedContent(
                        SourceType.REVIEW,
                        request.getReviewId(),
                        request.getProviderId(),
                        "Review reply violated moderation policy: " + finalDecision);
            }

        } catch (Exception e) {
            finishLog(textLog, ModerationLogStatus.FAILED);
            finalSafe = false;
            finalDecision = "REVIEW_REQUIRED";
        }

        return ReviewModerationResponseDTO.builder()
                .isSafe(finalSafe)
                .decision(finalDecision)
                .moderationLogId(textLog.getLogId())
                .toxicityScore(toxicityScore)
                .spamScore(spamScore)
                .hateSpeechScore(hateSpeechScore)
                .confidenceScore(confidenceScore)
                .build();
    }
}
