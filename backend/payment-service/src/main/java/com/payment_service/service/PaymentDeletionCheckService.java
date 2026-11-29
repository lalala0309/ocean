
package com.payment_service.service;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PaymentDeletionCheckService {

    private final NamedParameterJdbcTemplate jdbc;

    /*
     * =====================================================
     * DTO - LÝ DO CHẶN XÓA TÀI KHOẢN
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
     * TRẠNG THÁI PAYMENT ĐÃ KẾT THÚC XỬ LÝ
     * =====================================================
     *
     * Đối chiếu với PaymentStatus:
     *
     * PAID:
     *   Thanh toán thành công.
     *   Booking và Refund vẫn phải được kiểm tra riêng.
     *
     * FAILED:
     *   Thanh toán thất bại.
     *
     * EXPIRED:
     *   Giao dịch thanh toán hết hạn.
     *
     * CANCELLED:
     *   Giao dịch thanh toán đã hủy.
     *
     * REFUNDED:
     *   Payment đã ghi nhận hoàn tiền.
     *
     * Các trạng thái còn lại sẽ chặn xóa:
     *
     * PENDING
     * REFUND_PENDING
     * REVIEW_REQUIRED
     */
    private static final List<String> PAYMENT_TERMINAL =
            List.of(
                    "PAID",
                    "FAILED",
                    "EXPIRED",
                    "CANCELLED",
                    "REFUNDED"
            );

    /*
     * =====================================================
     * TRẠNG THÁI REFUND ĐƯỢC XEM LÀ HOÀN TẤT
     * =====================================================
     *
     * Theo RefundStatus:
     *
     * COMPLETED:
     *   SePay đã xác nhận hoàn tiền thành công.
     *
     * Những trạng thái sau vẫn chặn xóa:
     *
     * WAITING_BANK_INFO
     * PENDING
     * PROCESSING
     * FAILED
     * CANCELLED
     * REVIEW_REQUIRED
     *
     * CANCELLED được chặn vì chưa có đủ thông tin
     * xác nhận nghĩa vụ hoàn tiền đã được giải quyết.
     */
    private static final List<String> REFUND_TERMINAL =
            List.of(
                    "COMPLETED"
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

        /*
         * =====================================================
         * 1. KIỂM TRA PAYMENT CHƯA HOÀN TẤT
         * =====================================================
         *
         * Chặn:
         *
         * PENDING
         * REFUND_PENDING
         * REVIEW_REQUIRED
         *
         * Trạng thái không xác định hoặc NULL
         * cũng sẽ bị chặn.
         */
        Long pendingPayments = count("""
                SELECT COUNT(*)
                FROM payments
                WHERE customer_id = :customerId
                  AND (
                      status NOT IN (:terminal)
                      OR status IS NULL
                  )
                """, Map.of(
                "customerId", customerId,
                "terminal", PAYMENT_TERMINAL
        ));

        if (pendingPayments > 0) {

            blockers.add(new Blocker(
                    "PAYMENT_UNRESOLVED",
                    "Bạn còn giao dịch thanh toán "
                    + "chưa được xử lý hoàn tất.",
                    pendingPayments
            ));
        }

        /*
         * =====================================================
         * 2. KIỂM TRA PAYMENT CHƯA ĐỒNG BỘ BOOKING
         * =====================================================
         *
         * Payment Service có cơ chế đồng bộ kết quả
         * thanh toán sang Booking Service.
         *
         * Nếu booking_sync_pending = TRUE,
         * không cho phép xóa tài khoản.
         */
        Long pendingBookingSync = count("""
                SELECT COUNT(*)
                FROM payments
                WHERE customer_id = :customerId
                  AND booking_sync_pending = TRUE
                """, Map.of(
                "customerId", customerId
        ));

        if (pendingBookingSync > 0) {

            blockers.add(new Blocker(
                    "PAYMENT_BOOKING_SYNC_PENDING",
                    "Bạn còn giao dịch thanh toán "
                    + "chưa đồng bộ xong với đơn đặt.",
                    pendingBookingSync
            ));
        }

        /*
         * =====================================================
         * 3. KIỂM TRA REFUND CHƯA HOÀN TẤT
         * =====================================================
         *
         * Chỉ COMPLETED được xem là hoàn tất.
         *
         * Chặn:
         *
         * WAITING_BANK_INFO
         * PENDING
         * PROCESSING
         * FAILED
         * CANCELLED
         * REVIEW_REQUIRED
         *
         * Các trạng thái không xác định hoặc NULL
         * cũng sẽ bị chặn.
         */
        Long pendingRefunds = count("""
                SELECT COUNT(*)
                FROM payment_refunds
                WHERE customer_id = :customerId
                  AND (
                      status NOT IN (:terminal)
                      OR status IS NULL
                  )
                """, Map.of(
                "customerId", customerId,
                "terminal", REFUND_TERMINAL
        ));

        if (pendingRefunds > 0) {

            blockers.add(new Blocker(
                    "REFUND_UNRESOLVED",
                    "Bạn còn yêu cầu hoàn tiền "
                    + "chưa được giải quyết hoàn tất.",
                    pendingRefunds
            ));
        }

        /*
         * =====================================================
         * 4. KIỂM TRA REFUND COMPLETED THIẾU completed_at
         * =====================================================
         *
         * Refund có trạng thái COMPLETED nhưng
         * không ghi nhận thời điểm hoàn thành
         * được xem là dữ liệu chưa nhất quán.
         *
         * Chặn xóa để kiểm tra lại.
         */
        Long invalidCompletedRefunds = count("""
                SELECT COUNT(*)
                FROM payment_refunds
                WHERE customer_id = :customerId
                  AND status = 'COMPLETED'
                  AND completed_at IS NULL
                """, Map.of(
                "customerId", customerId
        ));

        if (invalidCompletedRefunds > 0) {

            blockers.add(new Blocker(
                    "REFUND_COMPLETION_TIME_MISSING",
                    "Có giao dịch hoàn tiền thiếu "
                    + "thời điểm xác nhận hoàn tất.",
                    invalidCompletedRefunds
            ));
        }

        /*
         * =====================================================
         * 5. TỔNG HỢP KẾT QUẢ
         * =====================================================
         *
         * Không có blocker:
         *   Payment Service xác nhận không phát hiện
         *   nghĩa vụ tài chính chưa hoàn tất
         *   theo các điều kiện đang kiểm tra.
         *
         * Có blocker:
         *   Không cho phép xóa tài khoản CUSTOMER.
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
