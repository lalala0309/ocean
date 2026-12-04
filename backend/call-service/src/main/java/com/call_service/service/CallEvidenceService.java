package com.call_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.call_service.dto.ArrivalCallEvidenceResponseDTO;
import com.call_service.dto.ArrivalCallEvidenceSummaryDTO;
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
    public ArrivalCallEvidenceResponseDTO getArrivalEvidence(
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

        // =====================================================
        // 1. TỔNG HỢP BẰNG CHỨNG BẰNG MỘT TRUY VẤN
        // =====================================================

        ArrivalCallEvidenceSummaryDTO summary =
                callSessionRepository
                        .summarizeArrivalEvidence(
                                bookingId,
                                callerId,
                                receiverId,
                                from,
                                to
                        );

        long totalCallCount =
                summary.getTotalCallCount();

        long missedCount =
                summary.getMissedCount();

        long rejectedCount =
                summary.getRejectedCount();

        long answeredCount =
                summary.getAnsweredCount();

        long callerCancelledCount =
                summary.getCallerCancelledCount();

        // =====================================================
        // 2. TÍNH SỐ CUỘC GỌI HỢP LỆ
        // =====================================================

        long validCallCount =
                missedCount
                        + rejectedCount
                        + answeredCount;

        // =====================================================
        // 3. GHI NHẬN THÔNG TIN XÁC MINH
        // =====================================================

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

        // =====================================================
        // 4. TRẢ RESPONSE THEO API HIỆN TẠI
        // =====================================================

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

    // =========================================================
    // VALIDATION — GIỮ NGUYÊN NGHIỆP VỤ
    // =========================================================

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