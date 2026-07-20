package com.call_service.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ArrivalCallEvidenceResponseDTO {

    private Long bookingId;

    private Long executorId;

    private Long customerId;

    private LocalDateTime fromTime;

    private LocalDateTime toTime;

    /*
     * Tổng số phiên gọi tìm được trong khoảng kiểm tra.
     */
    private long totalCallCount;

    /*
     * Tổng số cuộc gọi hợp lệ:
     * MISSED + REJECTED + ENDED đã từng được nghe.
     */
    private long validCallCount;

    /*
     * Các số liệu chi tiết để kiểm tra/debug.
     */
    private long missedCount;

    private long rejectedCount;

    private long answeredCount;

    /*
     * Người gọi chủ động tắt trước khi khách nghe.
     * Không được tính là bằng chứng.
     */
    private long callerCancelledCount;

    public boolean hasAtLeastThreeValidCalls() {
        return validCallCount >= 3;
    }
}