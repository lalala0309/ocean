package com.call_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.call_service.dto.ArrivalCallEvidenceResponseDTO;
import com.call_service.entity.CallStatus;
import com.call_service.repository.CallSessionRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallEvidenceService {

    private static final long REQUIRED_VALID_CALLS =
            3L;

    private final CallSessionRepository
            callSessionRepository;

    @Transactional(readOnly = true)
    public ArrivalCallEvidenceResponseDTO
            getArrivalEvidence(
                    Long bookingId,
                    Long callerId,
                    Long receiverId,
                    LocalDateTime from,
                    LocalDateTime to
            ) {

        validateRequest(
                bookingId,
                callerId,
                receiverId,
                from,
                to
        );

        /*
         * Tổng tất cả phiên gọi trong khoảng kiểm tra.
         */
        long totalCallCount =
                callSessionRepository
                        .countArrivalEvidenceCalls(
                                bookingId,
                                callerId,
                                receiverId,
                                from,
                                to
                        );

        /*
         * Khách không nghe và hệ thống đã chờ
         * đủ thời gian đổ chuông.
         */
        long missedCount =
                callSessionRepository
                        .countValidMissedCalls(
                                bookingId,
                                callerId,
                                receiverId,
                                from,
                                to
                        );

        /*
         * Khách chủ động từ chối.
         */
        long rejectedCount =
                callSessionRepository
                        .countCallsByStatus(
                                bookingId,
                                callerId,
                                receiverId,
                                CallStatus.REJECTED,
                                from,
                                to
                        );

        /*
         * Khách đã nghe.
         *
         * acceptedAt khác null chứng minh khách
         * từng nhận cuộc gọi.
         */
        long answeredCount =
                callSessionRepository
                        .countAcceptedCalls(
                                bookingId,
                                callerId,
                                receiverId,
                                from,
                                to
                        );

        /*
         * Người gọi tự tắt trước khi khách nhận.
         *
         * Đây không phải bằng chứng hợp lệ.
         */
        long callerCancelledCount =
                callSessionRepository
                        .countCallsByStatus(
                                bookingId,
                                callerId,
                                receiverId,
                                CallStatus.CANCELLED,
                                from,
                                to
                        );

        /*
         * Điều kiện mới:
         *
         * - MISSED được tính.
         * - REJECTED được tính.
         * - Khách đã nghe được tính.
         * - CANCELLED không được tính.
         */
        long validCallCount =
                missedCount
                + rejectedCount
                + answeredCount;

        log.info(
                "Arrival call evidence: "
                        + "bookingId={}, "
                        + "callerId={}, "
                        + "receiverId={}, "
                        + "from={}, "
                        + "to={}, "
                        + "total={}, "
                        + "valid={}/{}, "
                        + "missed={}, "
                        + "rejected={}, "
                        + "answered={}, "
                        + "callerCancelled={}",
                bookingId,
                callerId,
                receiverId,
                from,
                to,
                totalCallCount,
                validCallCount,
                REQUIRED_VALID_CALLS,
                missedCount,
                rejectedCount,
                answeredCount,
                callerCancelledCount
        );

        return ArrivalCallEvidenceResponseDTO
                .builder()
                .bookingId(
                        bookingId
                )
                .executorId(
                        callerId
                )
                .customerId(
                        receiverId
                )
                .fromTime(
                        from
                )
                .toTime(
                        to
                )
                .totalCallCount(
                        totalCallCount
                )
                .validCallCount(
                        validCallCount
                )
                .missedCount(
                        missedCount
                )
                .rejectedCount(
                        rejectedCount
                )
                .answeredCount(
                        answeredCount
                )
                .callerCancelledCount(
                        callerCancelledCount
                )
                .build();
    }

    private void validateRequest(
            Long bookingId,
            Long callerId,
            Long receiverId,
            LocalDateTime from,
            LocalDateTime to
    ) {

        if (bookingId == null) {
            throw new IllegalArgumentException(
                    "bookingId không được để trống"
            );
        }

        if (callerId == null) {
            throw new IllegalArgumentException(
                    "callerId không được để trống"
            );
        }

        if (receiverId == null) {
            throw new IllegalArgumentException(
                    "receiverId không được để trống"
            );
        }

        if (callerId.equals(receiverId)) {
            throw new IllegalArgumentException(
                    "callerId và receiverId không được giống nhau"
            );
        }

        if (from == null || to == null) {
            throw new IllegalArgumentException(
                    "Khoảng thời gian kiểm tra không được để trống"
            );
        }

        if (to.isBefore(from)) {
            throw new IllegalArgumentException(
                    "Thời gian kết thúc không được trước thời gian bắt đầu"
            );
        }
    }
}