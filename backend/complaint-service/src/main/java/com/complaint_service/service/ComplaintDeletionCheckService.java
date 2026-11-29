
package com.complaint_service.service;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ComplaintDeletionCheckService {

    private final NamedParameterJdbcTemplate jdbc;

    /*
     * Lý do không cho phép xóa tài khoản.
     */
    public record Blocker(
            String code,
            String message,
            Long count
    ) {
    }

    /*
     * Kết quả gửi về Auth Service.
     */
    public record CheckResponse(
            boolean eligible,
            List<Blocker> blockers
    ) {
    }

    /*
     * Các trạng thái khiếu nại đã kết thúc.
     *
     * Đối chiếu với ComplaintStatus:
     *
     * RESOLVED  - Đã giải quyết.
     * REJECTED  - Khiếu nại bị từ chối.
     * CANCELLED - Khiếu nại đã hủy.
     * CLOSED    - Khiếu nại đã đóng.
     *
     * Các trạng thái khác đều chặn xóa tài khoản.
     */
    private static final List<String> TERMINAL_STATUSES =
            List.of(
                    "RESOLVED",
                    "REJECTED",
                    "CANCELLED",
                    "CLOSED"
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

        Map<String, Object> params = Map.of(
                "customerId", customerId,
                "terminalStatuses", TERMINAL_STATUSES
        );

        /*
         * Chặn khi khách hàng còn khiếu nại:
         *
         * PENDING
         * WAITING_PROVIDER_RESPONSE
         * UNDER_REVIEW
         *
         * Đồng thời chặn các trạng thái chưa xác định
         * hoặc NULL để bảo đảm an toàn.
         */
        Long unresolvedCount = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM complaints
                WHERE customer_id = :customerId
                  AND (
                      status NOT IN (:terminalStatuses)
                      OR status IS NULL
                  )
                """, params, Long.class);

        long count = unresolvedCount == null
                ? 0L
                : unresolvedCount;

        /*
         * Không còn khiếu nại chưa giải quyết.
         */
        if (count == 0) {
            return new CheckResponse(
                    true,
                    List.of()
            );
        }

        /*
         * Còn khiếu nại chưa kết thúc.
         */
        return new CheckResponse(
                false,
                List.of(new Blocker(
                        "COMPLAINT_UNRESOLVED",
                        "Bạn còn khiếu nại chưa được giải quyết.",
                        count
                ))
        );
    }
}
