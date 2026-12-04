package com.call_service.service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Service;
import com.call_service.entity.CallSession;
import com.call_service.entity.CallSession;
import com.call_service.entity.CallStatus;
import com.call_service.repository.CallSessionRepository;
import com.call_service.dto.CallTimeoutRowDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallTimeoutService {

    private final TaskScheduler callTaskScheduler;

    private final CallSessionRepository callSessionRepository;

    private final CallTimeoutTransactionService
            callTimeoutTransactionService;

    /**
     * Giữ task theo callSessionId để có thể cancel
     * ngay khi accept/reject/cancel.
     */
    private final Map<Long, ScheduledFuture<?>>
            scheduledTasks =
            new ConcurrentHashMap<>();

    public void scheduleTimeout(
            Long callSessionId,
            LocalDateTime expiresAt
    ) {
        if (callSessionId == null
                || expiresAt == null) {

            log.error(
                    "Không thể schedule timeout: callSessionId={}, expiresAt={}",
                    callSessionId,
                    expiresAt
            );

            return;
        }

        cancelTimeout(callSessionId);

        Instant executionTime =
                expiresAt
                        .atZone(
                                ZoneId.systemDefault()
                        )
                        .toInstant();

        log.debug(
                "Schedule timeout callSessionId={} tại {}",
                callSessionId,
                expiresAt
        );

        ScheduledFuture<?> future =
                callTaskScheduler.schedule(
                        () -> executeTimeout(
                                callSessionId
                        ),
                        executionTime
                );

        if (future != null) {
            scheduledTasks.put(
                    callSessionId,
                    future
            );
        }
    }

    public void cancelTimeout(
            Long callSessionId
    ) {
        if (callSessionId == null) {
            return;
        }

        ScheduledFuture<?> task =
                scheduledTasks.remove(
                        callSessionId
                );

        if (task != null
                && !task.isDone()) {

            task.cancel(false);

            log.debug(
                    "Đã hủy timeout task callSessionId={}",
                    callSessionId
            );
        }
    }

    private void executeTimeout(
            Long callSessionId
    ) {
        /*
         * Bỏ task hiện tại khỏi map trước.
         * Nếu task chạy sớm, scheduleTimeout sẽ thêm task mới.
         */
        scheduledTasks.remove(
                callSessionId
        );

        try {
            LocalDateTime retryAt =
                    callTimeoutTransactionService
                            .markMissed(
                                    callSessionId
                            );

            if (retryAt != null) {
                scheduleTimeout(
                        callSessionId,
                        retryAt
                );
            }

        } catch (Exception exception) {
            log.error(
                    "Lỗi xử lý timeout callSessionId={}",
                    callSessionId,
                    exception
            );
        }
    }

        @EventListener(ApplicationReadyEvent.class)
        public void recoverRingingCalls() {

        List<CallTimeoutRowDTO> ringingCalls =
                callSessionRepository
                        .findTimeoutRowsByStatus(
                                CallStatus.RINGING
                        );

        LocalDateTime now =
                LocalDateTime.now();

        log.info(
                "Phục hồi {} cuộc gọi đang RINGING",
                ringingCalls.size()
        );

        for (CallTimeoutRowDTO callSession
                : ringingCalls) {

                Long callSessionId =
                        callSession.callSessionId();

                LocalDateTime expiresAt =
                        callSession.ringExpiresAt();

                if (expiresAt == null
                        || !expiresAt.isAfter(now)) {

                try {

                        LocalDateTime retryAt =
                                callTimeoutTransactionService
                                        .markMissed(
                                                callSessionId
                                        );

                        if (retryAt != null) {

                        scheduleTimeout(
                                callSessionId,
                                retryAt
                        );
                        }

                } catch (Exception exception) {

                        log.error(
                                "Không thể phục hồi call hết hạn, callSessionId={}",
                                callSessionId,
                                exception
                        );
                }

                } else {

                scheduleTimeout(
                        callSessionId,
                        expiresAt
                );
                }
        }
        }
}