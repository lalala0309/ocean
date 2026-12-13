
package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.booking_service.dto.BookingChartRowDTO;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.EmployeeStatisticsRowDTO;
import com.booking_service.dto.StaffBookingHistoryRowDTO;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;

@Repository
public interface BookingAssignmentRepository
        extends JpaRepository<BookingAssignment, Long> {

    // ============================================================
    // TRUY VẤN THÔNG TIN PHÂN CÔNG
    // ============================================================

    List<BookingAssignment> findByBooking_BookingId(
            Long bookingId);

    List<BookingAssignment> findByEmployeeId(
            Long employeeId);

    Optional<BookingAssignment> findByBooking_BookingIdAndEmployeeId(
            Long bookingId,
            Long employeeId);

    List<BookingAssignment> findByStaffUserIdOrderByAssignedAtDesc(
            Long staffUserId);

    List<BookingAssignment> findByEmployeeIdOrderByAssignedAtDesc(
            Long employeeId);

    Optional<BookingAssignment> findTopByBooking_BookingIdOrderByAssignedAtDesc(
            Long bookingId);

    Optional<BookingAssignment> findTopByBooking_BookingIdAndStaffUserIdOrderByAssignedAtDesc(
            Long bookingId,
            Long staffUserId);

    Optional<BookingAssignment> findFirstByBooking_BookingIdOrderByAssignedAtDesc(
            Long bookingId);

    Optional<BookingAssignment> findFirstByBooking_BookingIdAndStatusOrderByAssignedAtDesc(
            Long bookingId,
            String status);

    boolean existsByBooking_BookingId(
            Long bookingId);

    boolean existsByBooking_BookingIdAndStaffUserId(
            Long bookingId,
            Long staffUserId);

    // ============================================================
    // KIỂM TRA KHẢ NĂNG PHỤC VỤ CỦA NHÂN VIÊN
    // ============================================================

    /*
     * Kiểm tra nhân viên đang bận thực hiện đơn dịch vụ.
     * Đơn đặt trước đang CONFIRMED chưa được tính là đang bận.
     */
    @Query("""
            SELECT DISTINCT a.employeeId

            FROM BookingAssignment a
            JOIN a.booking b

            WHERE a.employeeId IN :employeeIds
              AND b.status IN :activeStatuses
              AND a.status = 'ASSIGNED'

              AND (
                  b.bookingType IS NULL
                  OR b.bookingType =
                      com.booking_service.entity.BookingType.INSTANT
                  OR b.status <>
                      com.booking_service.entity.BookingStatus.CONFIRMED
              )
            """)
    List<Long> findBusyEmployeeIds(
            @Param("employeeIds") List<Long> employeeIds,
            @Param("activeStatuses") List<BookingStatus> activeStatuses);

    /*
     * Kiểm tra trùng lịch giữa các đơn đã phân công.
     * Đơn đặt trước sử dụng giờ nghiệp vụ.
     * Đơn đặt ngay sử dụng giờ lưu trữ.
     */
    @Query(value = """
            SELECT CASE

                WHEN EXISTS (
                    SELECT 1

                    FROM booking_assignments a

                    JOIN bookings b
                        ON b.booking_id = a.booking_id

                    WHERE a.employee_id = :employeeId
                      AND a.status = 'ASSIGNED'
                      AND b.status IN (:activeStatuses)

                      AND (
                          (
                              b.booking_type = 'SCHEDULED'

                              AND b.scheduled_time < :endTime

                              AND DATE_ADD(
                                  b.scheduled_time,
                                  INTERVAL b.duration_minutes MINUTE
                              ) > :startTime
                          )

                          OR

                          (
                              (
                                  b.booking_type IS NULL
                                  OR b.booking_type = 'INSTANT'
                              )

                              AND b.scheduled_time < :storageEndTime

                              AND DATE_ADD(
                                  b.scheduled_time,
                                  INTERVAL b.duration_minutes MINUTE
                              ) > :storageStartTime
                          )
                      )
                )

                THEN 1
                ELSE 0

            END
            """, nativeQuery = true)
    Long existsOverlappingAssignedBooking(
            @Param("employeeId") Long employeeId,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime,
            @Param("storageStartTime") LocalDateTime storageStartTime,
            @Param("storageEndTime") LocalDateTime storageEndTime,
            @Param("activeStatuses") List<String> activeStatuses);

    // ============================================================
    // THỐNG KÊ PHÂN CÔNG CỦA NHÀ CUNG CẤP
    // ============================================================

    // Lấy danh sách phân công thuộc các đơn hoàn thành trong kỳ.
    @Query("""
            SELECT a

            FROM BookingAssignment a
            JOIN FETCH a.booking b

            WHERE b.providerId = :providerId
              AND b.status = :completedStatus
              AND b.completedAt >= :from
              AND b.completedAt < :to

            ORDER BY b.completedAt DESC
            """)
    List<BookingAssignment> findCompletedAssignmentsForStatistics(
            @Param("providerId") Long providerId,
            @Param("completedStatus") BookingStatus completedStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Lấy danh sách đơn được phân công trong khoảng thời gian.
    @Query("""
            SELECT a

            FROM BookingAssignment a
            JOIN FETCH a.booking b

            WHERE b.providerId = :providerId
              AND a.assignedAt >= :from
              AND a.assignedAt < :to

            ORDER BY a.assignedAt DESC
            """)
    List<BookingAssignment> findAssignmentsForStatistics(
            @Param("providerId") Long providerId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // ============================================================
    // THỐNG KÊ HIỆU SUẤT NHÂN VIÊN
    // ============================================================

    // Tổng hợp số đơn được phân công theo từng nhân viên.
    @Query("""
            SELECT
                a.employeeId AS employeeId,
                COUNT(a) AS bookingCount

            FROM BookingAssignment a
            JOIN a.booking b

            WHERE b.providerId = :providerId
              AND a.assignedAt >= :from
              AND a.assignedAt < :to

            GROUP BY a.employeeId
            """)
    List<EmployeeStatisticsRowDTO> summarizeEmployeeAssignments(
            @Param("providerId") Long providerId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Tổng hợp số đơn và giá trị đơn hoàn thành của từng nhân viên.
    @Query("""
            SELECT
                a.employeeId AS employeeId,
                COUNT(a) AS bookingCount,
                SUM(b.totalPrice) AS bookingValue

            FROM BookingAssignment a
            JOIN a.booking b

            WHERE b.providerId = :providerId
              AND b.status = :completedStatus
              AND b.completedAt >= :from
              AND b.completedAt < :to

            GROUP BY a.employeeId
            """)
    List<EmployeeStatisticsRowDTO> summarizeEmployeeCompletedBookings(
            @Param("providerId") Long providerId,
            @Param("completedStatus") BookingStatus completedStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // ============================================================
    // THỐNG KÊ CÔNG VIỆC CỦA NHÂN VIÊN
    // ============================================================

    // Lấy danh sách đơn được phân công trong kỳ.
    @Query("""
            SELECT a

            FROM BookingAssignment a
            JOIN FETCH a.booking b

            WHERE a.staffUserId = :staffUserId
              AND a.status = 'ASSIGNED'
              AND a.assignedAt >= :from
              AND a.assignedAt < :to

            ORDER BY a.assignedAt DESC
            """)
    List<BookingAssignment> findStaffAssignmentsForStatistics(
            @Param("staffUserId") Long staffUserId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Lấy danh sách đơn hoàn thành trong kỳ.
    @Query("""
            SELECT a

            FROM BookingAssignment a
            JOIN FETCH a.booking b

            WHERE a.staffUserId = :staffUserId
              AND a.status = 'ASSIGNED'
              AND b.status = :completedStatus
              AND b.completedAt >= :from
              AND b.completedAt < :to

            ORDER BY b.completedAt DESC
            """)
    List<BookingAssignment> findStaffCompletedAssignmentsForStatistics(
            @Param("staffUserId") Long staffUserId,
            @Param("completedStatus") BookingStatus completedStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Đếm số đơn được phân công cho nhân viên.
    @Query("""
            SELECT COUNT(a)

            FROM BookingAssignment a
            JOIN a.booking b

            WHERE a.staffUserId = :staffUserId
              AND a.status = 'ASSIGNED'
              AND a.assignedAt >= :from
              AND a.assignedAt < :to
            """)
    long countStaffAssignedBookings(
            @Param("staffUserId") Long staffUserId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Tổng hợp số lượng và giá trị dịch vụ hoàn thành.
    @Query("""
            SELECT new com.booking_service.dto.BookingValueSummaryDTO(
                COUNT(a),
                SUM(b.finalPrice)
            )

            FROM BookingAssignment a
            JOIN a.booking b

            WHERE a.staffUserId = :staffUserId
              AND a.status = 'ASSIGNED'
              AND b.status = :completedStatus
              AND b.completedAt >= :from
              AND b.completedAt < :to
            """)
    BookingValueSummaryDTO summarizeStaffCompletedBookings(
            @Param("staffUserId") Long staffUserId,
            @Param("completedStatus") BookingStatus completedStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // ============================================================
    // BIỂU ĐỒ THỐNG KÊ THEO MÚI GIỜ NGHIỆP VỤ
    // ============================================================

    /*
     * Thống kê số đơn hoàn thành theo ngày nghiệp vụ.
     * Khoảng from/to được truyền theo múi giờ lưu trữ.
     * offsetSeconds dùng để chuyển đổi ngày phân nhóm.
     */
    @Query(value = """
            SELECT
                DATE_FORMAT(
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        b.completed_at
                    ),
                    '%Y-%m-%d'
                ) AS period,

                COUNT(*) AS bookingCount,

                COALESCE(
                    SUM(b.final_price),
                    0
                ) AS bookingValue

            FROM booking_assignments a

            JOIN bookings b
                ON b.booking_id = a.booking_id

            WHERE a.staff_user_id = :staffUserId
              AND a.status = 'ASSIGNED'
              AND b.status = 'COMPLETED'
              AND b.completed_at >= :from
              AND b.completed_at < :to

            GROUP BY DATE_FORMAT(
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    b.completed_at
                ),
                '%Y-%m-%d'
            )
            """, nativeQuery = true)
    List<BookingChartRowDTO> findStaffDailyChart(
            @Param("staffUserId") Long staffUserId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("offsetSeconds") long offsetSeconds);

    // Thống kê số đơn hoàn thành theo tháng nghiệp vụ.
    @Query(value = """
            SELECT
                DATE_FORMAT(
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        b.completed_at
                    ),
                    '%Y-%m'
                ) AS period,

                COUNT(*) AS bookingCount,

                COALESCE(
                    SUM(b.final_price),
                    0
                ) AS bookingValue

            FROM booking_assignments a

            JOIN bookings b
                ON b.booking_id = a.booking_id

            WHERE a.staff_user_id = :staffUserId
              AND a.status = 'ASSIGNED'
              AND b.status = 'COMPLETED'
              AND b.completed_at >= :from
              AND b.completed_at < :to

            GROUP BY DATE_FORMAT(
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    b.completed_at
                ),
                '%Y-%m'
            )
            """, nativeQuery = true)
    List<BookingChartRowDTO> findStaffMonthlyChart(
            @Param("staffUserId") Long staffUserId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("offsetSeconds") long offsetSeconds);

    // ============================================================
    // LỊCH SỬ ĐƠN DỊCH VỤ CỦA NHÂN VIÊN
    // ============================================================

    // Lấy thông tin lịch sử đơn hoàn thành trong kỳ.
    @Query("""
            SELECT new com.booking_service.dto.StaffBookingHistoryRowDTO(
                b.bookingId,
                b.serviceName,
                b.packageName,
                b.customerName,
                b.completedAt,
                b.finalPrice,
                b.status
            )

            FROM BookingAssignment a
            JOIN a.booking b

            WHERE a.staffUserId = :staffUserId
              AND a.status = 'ASSIGNED'
              AND b.status = :completedStatus
              AND b.completedAt >= :from
              AND b.completedAt < :to

            ORDER BY b.completedAt DESC
            """)
    List<StaffBookingHistoryRowDTO> findStaffHistoryRows(
            @Param("staffUserId") Long staffUserId,
            @Param("completedStatus") BookingStatus completedStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Lấy danh sách phân công kèm thông tin đơn dịch vụ.
    @Query("""
            SELECT a

            FROM BookingAssignment a
            JOIN FETCH a.booking

            WHERE a.staffUserId = :staffUserId

            ORDER BY a.assignedAt DESC
            """)
    List<BookingAssignment> findStaffAssignmentsWithBooking(
            @Param("staffUserId") Long staffUserId);
}
