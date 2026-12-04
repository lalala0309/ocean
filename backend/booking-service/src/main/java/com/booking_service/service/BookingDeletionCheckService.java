
package com.booking_service.service;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BookingDeletionCheckService {

    private final NamedParameterJdbcTemplate jdbc;

    /*
     * =====================================================
     * DTO - LÝ DO KHÔNG ĐƯỢC XÓA TÀI KHOẢN
     * =====================================================
     */
    public record Blocker(
            String code,
            String message,
            Long count
    ) {
    }

    /*
     * =====================================================
     * DTO - KẾT QUẢ KIỂM TRA
     * =====================================================
     */
    public record CheckResponse(
            boolean eligible,
            List<Blocker> blockers
    ) {
    }

    /*
     * =====================================================
     * TRẠNG THÁI BOOKING ĐÃ KẾT THÚC
     * =====================================================
     *
     * Các trạng thái khác đều được xem là chưa kết thúc.
     */
    private static final List<String> TERMINAL_STATUSES =
            List.of(
                    "COMPLETED",
                    "CANCELLED",
                    "REJECTED",
                    "BOOM"
            );

    /*
     * =====================================================
     * KIỂM TRA ĐIỀU KIỆN XÓA TÀI KHOẢN CUSTOMER
     * =====================================================
     */
    public CheckResponse check(Long customerId) {

        if (customerId == null || customerId <= 0) {
            throw new IllegalArgumentException(
                    "Customer ID không hợp lệ."
            );
        }

        List<Blocker> blockers = new ArrayList<>();

        LocalDateTime cutoff =
                LocalDateTime.now().minusHours(48);

        Map<String, Object> params = Map.of(
                "customerId", customerId,
                "terminalStatuses", TERMINAL_STATUSES,
                "cutoff", cutoff
        );

        Map<String, Object> bookingCounts =
        jdbc.queryForMap("""
                SELECT
                    COUNT(
                        CASE
                            WHEN status NOT IN (:terminalStatuses)
                                 OR status IS NULL
                            THEN 1
                        END
                    ) AS active_count,

                    COUNT(
                        CASE
                            WHEN status = 'COMPLETED'
                                 AND completed_at > :cutoff
                            THEN 1
                        END
                    ) AS recent_completed_count,

                    COUNT(
                        CASE
                            WHEN status = 'COMPLETED'
                                 AND completed_at IS NULL
                            THEN 1
                        END
                    ) AS missing_completion_count

                FROM bookings
                WHERE customer_id = :customerId
                """,
                params
        );

        /*
         * =====================================================
         * 1. KIỂM TRA BOOKING CHƯA KẾT THÚC
         * =====================================================
         *
         * Bao gồm:
         * PENDING_PAYMENT
         * PENDING
         * CONFIRMED
         * ON_THE_WAY
         * ARRIVAL_CONFIRMING
         * ARRIVED
         * IN_PROGRESS
         * COMPLETION_CONFIRMING
         *
         * Trạng thái mới hoặc NULL cũng sẽ bị chặn.
         */
        Long activeBookings =
                ((Number) bookingCounts.get(
                        "active_count"
                )).longValue();

        if (activeBookings > 0) {

            blockers.add(new Blocker(
                    "BOOKING_ACTIVE",
                    "Bạn còn đơn đặt dịch vụ chưa kết thúc.",
                    activeBookings
            ));
        }

        /*
         * =====================================================
         * 2. BOOKING COMPLETED CHƯA ĐỦ 48 GIỜ
         * =====================================================
         *
         * Lấy thời gian hoàn thành thực tế
         * từ bookings.completed_at.
         */
        Long recentCompletedBookings =
                ((Number) bookingCounts.get(
                        "recent_completed_count"
                )).longValue();

        if (recentCompletedBookings > 0) {

            blockers.add(new Blocker(
                    "BOOKING_48H",
                    "Bạn có đơn hàng hoàn thành "
                    + "chưa đủ 48 giờ.",
                    recentCompletedBookings
            ));
        }

        /*
         * =====================================================
         * 3. BOOKING COMPLETED THIẾU completed_at
         * =====================================================
         *
         * Nếu không xác định được thời điểm hoàn thành
         * thì không thể tính mốc 48 giờ.
         *
         * Do đó phải chặn xóa tài khoản.
         */
        Long missingCompletionTime =
                ((Number) bookingCounts.get(
                        "missing_completion_count"
                )).longValue();

        if (missingCompletionTime > 0) {

            blockers.add(new Blocker(
                    "BOOKING_COMPLETION_TIME_MISSING",
                    "Có đơn hàng chưa xác định được "
                    + "thời gian hoàn thành.",
                    missingCompletionTime
            ));
        }

        /*
         * =====================================================
         * 4. KIỂM TRA BOOKING REFUND OUTBOX
         * =====================================================
         *
         * Trạng thái hiện tại:
         *
         * PENDING:
         *   Chưa gửi hoặc đang chờ retry.
         *
         * PROCESSING:
         *   Đang gửi yêu cầu sang Payment Service.
         *
         * SENT:
         *   Payment Service đã phản hồi thành công.
         *
         * Chỉ SENT mới được xem là đã chuyển giao
         * yêu cầu sang Payment Service.
         *
         * Trạng thái khác hoặc NULL sẽ bị chặn.
         *
         * LƯU Ý:
         * SENT không có nghĩa tiền đã được hoàn.
         * PaymentDeletionCheckService vẫn phải kiểm tra
         * trạng thái hoàn tiền thực tế.
         */
        Long pendingRefundOutbox = count("""
                SELECT COUNT(*)
                FROM booking_refund_outbox
                WHERE customer_id = :customerId
                  AND (
                      status <> 'SENT'
                      OR status IS NULL
                  )
                """, params);

        if (pendingRefundOutbox > 0) {

            blockers.add(new Blocker(
                    "BOOKING_REFUND_OUTBOX_PENDING",
                    "Bạn còn yêu cầu hoàn tiền "
                    + "chưa được chuyển xử lý thành công.",
                    pendingRefundOutbox
            ));
        }

        /*
         * =====================================================
         * 5. TỔNG HỢP KẾT QUẢ
         * =====================================================
         *
         * Không có blocker:
         *   Booking Service cho phép tiếp tục
         *   kiểm tra tại Complaint và Payment.
         *
         * Có blocker:
         *   Chặn xóa tài khoản.
         */
        return new CheckResponse(
                blockers.isEmpty(),
                List.copyOf(blockers)
        );
    }

    /*
     * =====================================================
     * HÀM HỖ TRỢ COUNT
     * =====================================================
     */
    private Long count(
            String sql,
            Map<String, Object> params
    ) {

        Long result = jdbc.queryForObject(
                sql,
                params,
                Long.class
        );

        return result == null ? 0L : result;
    }
}
