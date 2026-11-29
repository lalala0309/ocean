package com.moderation_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.Supplier;

import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.moderation_service.client.AiModerationClient;
import com.moderation_service.dto.ai.AiImageScanRequestDTO;
import com.moderation_service.dto.ai.AiImageScanResponseDTO;
import com.moderation_service.dto.ai.AiTextScanRequestDTO;
import com.moderation_service.dto.ai.AiTextScanResponseDTO;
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
import lombok.extern.slf4j.Slf4j;

/**
 * Dùng chung cho Chat, Review và Review Reply. Không thay đổi schema hoặc API.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ModerationExecutionService {
    private final AiModerationClient aiModerationClient;
    private final ModerationLogRepository moderationLogRepository;
    private final TextScanResultRepository textScanResultRepository;
    private final ImageScanResultRepository imageScanResultRepository;
    private final BlockedContentRepository blockedContentRepository;
    private final TransactionTemplate transactionTemplate;

    enum Decision {
        SAFE, FLAGGED, REVIEW_REQUIRED, BLOCKED;

        // Quyết định nghiêm trọng hơn không bị ghi đè bởi kết quả sau.
        Decision merge(Decision other) {
            return ordinal() >= other.ordinal() ? this : other;
        }
    }

    enum Kind {
        CHAT, REVIEW, REPLY
    }

    record Scan(SourceType source, ContentType type, Decision decision,
            AiTextScanResponseDTO text, AiImageScanResponseDTO image) {
    }

    static final class Outcome {
        Long logId;
        Decision decision = Decision.SAFE;
        BigDecimal toxicity = BigDecimal.ZERO, spam = BigDecimal.ZERO, hate = BigDecimal.ZERO;
        BigDecimal violence = BigDecimal.ZERO, blood = BigDecimal.ZERO, gore = BigDecimal.ZERO;
        BigDecimal dead = BigDecimal.ZERO, weapon = BigDecimal.ZERO, horror = BigDecimal.ZERO;
        BigDecimal adult = BigDecimal.ZERO, confidence = BigDecimal.ZERO;

        boolean safe() {
            return decision == Decision.SAFE;
        }

        boolean allowed() {
            return safe() || decision == Decision.FLAGGED;
        }

        void add(Scan scan) {
            decision = decision.merge(scan.decision());
            if (scan.text() != null) {
                var r = scan.text();
                toxicity = toxicity.max(r.getToxicityScore());
                spam = spam.max(r.getSpamScore());
                hate = hate.max(r.getHateSpeechScore());
                confidence = confidence.max(r.getConfidenceScore());
            }
            if (scan.image() != null) {
                var r = scan.image();
                violence = violence.max(r.getViolenceScore());
                blood = blood.max(r.getBloodScore());
                gore = gore.max(r.getGoreScore());
                dead = dead.max(r.getDeadBodyScore());
                weapon = weapon.max(r.getWeaponScore());
                horror = horror.max(r.getHorrorScore());
                adult = adult.max(r.getAdultContentScore());
                confidence = confidence.max(r.getConfidenceScore());
            }
        }
    }

    /**
     * BE10/DB12: không giữ transaction trong lúc gọi AI.
     * Ghi log và kết quả cùng một transaction sau khi hoàn tất kiểm duyệt.
     */
    Outcome execute(Kind kind, Long sourceId, Long userId, String text, List<String> urls) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("Moderation must be invoked outside a database transaction");
        }
        long started = System.nanoTime();
        SourceType textSource = kind == Kind.CHAT ? SourceType.CHAT : SourceType.REVIEW;
        SourceType imageSource = kind == Kind.CHAT ? SourceType.CHAT : SourceType.IMAGE;
        List<Scan> scans = new ArrayList<>();
        Outcome outcome = new Outcome();
        // Giữ kiểm duyệt tuần tự và đầy đủ log; không bỏ ảnh sau BLOCKED.
        if (text != null && !text.isBlank()) {
            Scan scan = scanText(textSource, text);
            scans.add(scan);
            outcome.add(scan);
        }
        if (urls != null) {
            for (String url : urls) {
                Scan scan = scanImage(imageSource, url);
                scans.add(scan);
                outcome.add(scan);
            }
        }
        long aiFinished = System.nanoTime();
        if (!scans.isEmpty()) {
            // BE09/DB12: insert log với trạng thái cuối, bỏ UPDATE PENDING -> PROCESSED.
            // Mọi lỗi ghi DB phải rollback; không bị catch như lỗi AI.
            transactionTemplate.executeWithoutResult(status -> persist(kind, sourceId, userId, scans, outcome));
        }
        long finished = System.nanoTime();
        log.info("[MODERATION] kind={} scans={} decision={} ai_ms={} db_ms={} total_ms={}",
                kind, scans.size(), outcome.decision, millis(aiFinished - started),
                millis(finished - aiFinished), millis(finished - started));
        return outcome;
    }

    private Scan scanText(SourceType source, String text) {
        return callAi(source, ContentType.TEXT, () -> {
            var r = aiModerationClient.scanText(AiTextScanRequestDTO.builder().text(text).build());
            if (r == null)
                throw new IllegalArgumentException("Missing AI response");
            Decision d = decision(r.getDecision(), r.getIsSafe());
            scores(r.getToxicityScore(), r.getSpamScore(), r.getHateSpeechScore(), r.getConfidenceScore());
            return new Scan(source, ContentType.TEXT, d, r, null);
        });
    }

    private Scan scanImage(SourceType source, String url) {
        return callAi(source, ContentType.IMAGE, () -> {
            var r = aiModerationClient.scanImage(AiImageScanRequestDTO.builder().imageUrl(url).build());
            if (r == null)
                throw new IllegalArgumentException("Missing AI response");
            Decision d = decision(r.getDecision(), r.getIsSafe());
            scores(r.getViolenceScore(), r.getBloodScore(), r.getGoreScore(), r.getDeadBodyScore(),
                    r.getWeaponScore(), r.getHorrorScore(), r.getAdultContentScore(), r.getConfidenceScore());
            if (r.getNudityDetected() == null)
                throw new IllegalArgumentException("Missing nudityDetected");
            return new Scan(source, ContentType.IMAGE, d, null, r);
        });
    }

    // BE15: fail closed; chỉ bắt lỗi ở phạm vi gọi AI/kiểm tra response.
    // Không log nội dung chat, URL, token hoặc body lỗi của Feign.
    private Scan callAi(SourceType source, ContentType type, Supplier<Scan> call) {
        long start = System.nanoTime();
        try {
            Scan result = call.get();
            log.info("[MODERATION-AI] type={} decision={} elapsed_ms={}", type, result.decision(),
                    millis(System.nanoTime() - start));
            return result;
        } catch (RuntimeException e) {
            log.warn("[MODERATION-AI] type={} error={} elapsed_ms={}", type, e.getClass().getSimpleName(),
                    millis(System.nanoTime() - start));
            return new Scan(source, type, Decision.REVIEW_REQUIRED, null, null);
        }
    }

    private static Decision decision(String raw, Boolean safe) {
        if (raw == null || safe == null)
            throw new IllegalArgumentException("Missing AI decision");
        Decision d = Decision.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        if (safe != (d == Decision.SAFE))
            throw new IllegalArgumentException("Inconsistent AI decision");
        return d;
    }

    private static void scores(BigDecimal... values) {
        for (BigDecimal value : values) {
            if (value == null || value.signum() < 0 || value.compareTo(BigDecimal.ONE) > 0) {
                throw new IllegalArgumentException("Invalid AI score");
            }
        }
    }

    private void persist(Kind kind, Long sourceId, Long userId, List<Scan> scans, Outcome outcome) {
        // Giữ thứ tự ghi text trước, ảnh sau; ID đầu tiên vẫn là mainLogId.
        boolean imageViolationRecorded = false;
        for (Scan scan : scans) {
            boolean failed = scan.text() == null && scan.image() == null;
            ModerationLog entry = moderationLogRepository.save(ModerationLog.builder()
                    .sourceType(scan.source()).sourceId(sourceId).userId(userId)
                    .contentType(scan.type())
                    .status(failed ? ModerationLogStatus.FAILED : ModerationLogStatus.PROCESSED)
                    .processedAt(LocalDateTime.now()).build());
            if (outcome.logId == null)
                outcome.logId = entry.getLogId();
            if (scan.text() != null) {
                var r = scan.text();
                textScanResultRepository.save(TextScanResult.builder().log(entry)
                        .isSafe(scan.decision() == Decision.SAFE)
                        .toxicityScore(r.getToxicityScore()).spamScore(r.getSpamScore())
                        .hateSpeechScore(r.getHateSpeechScore()).detectedLanguage(r.getDetectedLanguage())
                        .reason(r.getReason()).build());
            }
            if (scan.image() != null) {
                var r = scan.image();
                imageScanResultRepository.save(ImageScanResult.builder().log(entry)
                        .isSafe(scan.decision() == Decision.SAFE)
                        .violenceScore(r.getViolenceScore()).bloodScore(r.getBloodScore())
                        .goreScore(r.getGoreScore()).deadBodyScore(r.getDeadBodyScore())
                        .weaponScore(r.getWeaponScore()).horrorScore(r.getHorrorScore())
                        .adultContentScore(r.getAdultContentScore()).nudityDetected(r.getNudityDetected())
                        .objectDetected(r.getObjectDetected()).confidenceScore(r.getConfidenceScore()).build());
                // BE06/DB18: tối đa một lần kiểm tra block IMAGE cho cùng review/request.
                if (kind == Kind.REVIEW && scan.decision() != Decision.SAFE && !imageViolationRecorded) {
                    saveBlocked(SourceType.IMAGE, sourceId, userId,
                            "Image violated moderation policy: " + r.getDecision());
                    imageViolationRecorded = true;
                }
            }
        }
        if (kind == Kind.CHAT && !outcome.allowed()) {
            saveBlocked(SourceType.CHAT, sourceId, userId, "Chat violated moderation policy: " + outcome.decision);
        } else if (kind == Kind.REVIEW && !outcome.safe()) {
            saveBlocked(SourceType.REVIEW, sourceId, userId, "Review violated moderation policy: " + outcome.decision);
        } else if (kind == Kind.REPLY && !outcome.safe() && scans.get(0).text() != null) {
            saveBlocked(SourceType.REVIEW, sourceId, userId,
                    "Review reply violated moderation policy: " + outcome.decision);
        }
    }

    private void saveBlocked(SourceType source, Long sourceId, Long userId, String reason) {
        // Giữ semantics cũ theo source_type/source_id; không giả định đây là unique
        // key.
        if (blockedContentRepository.existsBySourceTypeAndSourceId(source, sourceId))
            return;
        blockedContentRepository.save(BlockedContent.builder().sourceType(source).sourceId(sourceId)
                .userId(userId).reason(reason).blockLevel(BlockLevel.SOFT).actionTaken(ActionTaken.HIDE).build());
    }

    private static long millis(long nanos) {
        return nanos / 1_000_000;
    }
}
