package com.call_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.call_service.dto.CallSessionResponseDTO;
import com.call_service.entity.CallEventType;
import com.call_service.entity.CallSession;
import com.call_service.entity.CallStatus;
import com.call_service.repository.CallSessionRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallTimeoutTransactionService {

    private final CallSessionRepository callSessionRepository;

    private final CallRealtimeService callRealtimeService;

    /**
     * @return:
     * - null: không cần schedule lại.
     * - LocalDateTime: task chạy sớm, cần schedule lại tại thời điểm này.
     */
    @Transactional
    public LocalDateTime markMissed(
            Long callSessionId
    ) {
        log.info(
                "Kiểm tra timeout callSessionId={}",
                callSessionId
        );

        CallSession callSession =
                callSessionRepository
                        .findByIdForUpdate(callSessionId)
                        .orElse(null);

        if (callSession == null) {
            log.warn(
                    "Không tìm thấy callSessionId={} để xử lý timeout",
                    callSessionId
            );

            return null;
        }

        if (callSession.getStatus()
                != CallStatus.RINGING) {

            log.info(
                    "Bỏ qua timeout callSessionId={}, status={}",
                    callSessionId,
                    callSession.getStatus()
            );

            return null;
        }

        LocalDateTime expiresAt =
                callSession.getRingExpiresAt();

        if (expiresAt == null) {
            log.error(
                    "callSessionId={} không có ringExpiresAt",
                    callSessionId
            );

            return null;
        }

        LocalDateTime now =
                LocalDateTime.now();

        /*
         * Scheduler có thể kích hoạt sớm vài mili giây.
         * Khi đó trả expiresAt để CallTimeoutService schedule lại.
         */
        if (now.isBefore(expiresAt)) {
            log.info(
                    "Task chạy sớm, sẽ schedule lại: callSessionId={}, now={}, expiresAt={}",
                    callSessionId,
                    now,
                    expiresAt
            );

            return expiresAt;
        }

        callSession.setStatus(
                CallStatus.MISSED
        );

        callSession.setEndedAt(now);

        /*
         * MISSED do hệ thống xử lý.
         */
        callSession.setEndedById(null);
        callSession.setDurationSeconds(0L);

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        callRealtimeService.sendCallEvent(
                saved.getCallerId(),
                CallEventType.CALL_MISSED,
                responseDTO
        );

        if (!saved.getCallerId().equals(
                saved.getReceiverId()
        )) {
            callRealtimeService.sendCallEvent(
                    saved.getReceiverId(),
                    CallEventType.CALL_MISSED,
                    responseDTO
            );
        }

        log.info(
                "Đã chuyển callSessionId={} sang MISSED",
                callSessionId
        );

        return null;
    }

    private CallSessionResponseDTO toResponseDTO(
            CallSession callSession
    ) {
        return new CallSessionResponseDTO(
                callSession.getCallSessionId(),
                callSession.getBookingId(),
                callSession.getCallerId(),
                callSession.getReceiverId(),
                callSession.getCallType(),
                callSession.getStatus(),
                callSession.getStartedAt(),
                callSession.getRingExpiresAt(),
                callSession.getAcceptedAt(),
                callSession.getEndedAt(),
                callSession.getEndedById(),
                callSession.getDurationSeconds()
        );
    }
}