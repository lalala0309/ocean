package com.booking_service.dto.arrival;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ArrivalResolutionResponseDTO {

    private Long bookingId;

    private String bookingStatus;

    private String resolutionType;

    private String noShowResult;

    /*
     * Tổng tất cả phiên gọi trong khoảng kiểm tra.
     */
    private long totalCallCount;

    /*
     * Tổng cuộc gọi được tính làm bằng chứng.
     */
    private long validCallCount;

    /*
     * Khách không nghe, cuộc gọi tự hết thời gian.
     */
    private long missedCount;

    /*
     * Khách chủ động từ chối.
     */
    private long rejectedCount;

    /*
     * Khách đã nghe máy.
     */
    private long answeredCount;

    /*
     * Người gọi tự tắt khi khách chưa nghe.
     * Không được tính.
     */
    private long callerCancelledCount;

    private LocalDateTime reportedAt;

    private LocalDateTime waitingDeadline;

    private LocalDateTime processedAt;

    private String message;
}