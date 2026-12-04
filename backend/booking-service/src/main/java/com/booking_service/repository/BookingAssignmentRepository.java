
package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.booking_service.dto.EmployeeStatisticsRowDTO;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.BookingChartRowDTO;
import com.booking_service.dto.StaffBookingHistoryRowDTO;

@Repository
public interface BookingAssignmentRepository
        extends JpaRepository<BookingAssignment, Long> {

    List<BookingAssignment> findByBooking_BookingId(Long bookingId);

    List<BookingAssignment> findByEmployeeId(Long employeeId);

    Optional<BookingAssignment> findByBooking_BookingIdAndEmployeeId(
            Long bookingId,
            Long employeeId);

    // Kiểm tra nhân viên đang bận xử lý đơn.
    // SCHEDULED đang CONFIRMED chưa được tính là BUSY hiện tại.
    @Query("""
            SELECT DISTINCT a.employeeId
            FROM BookingAssignment a
            JOIN a.booking b
            WHERE a.employeeId IN :employeeIds
              AND b.status IN :activeStatuses
              AND a.status = 'ASSIGNED'
              AND (
                  b.bookingType IS NULL
                  OR b.bookingType = com.booking_service.entity.BookingType.INSTANT
                  OR b.status <> com.booking_service.entity.BookingStatus.CONFIRMED
              )
            """)
    List<Long> findBusyEmployeeIds(
            @Param("employeeIds") List<Long> employeeIds,
            @Param("activeStatuses") List<BookingStatus> activeStatuses);

    // Kiểm tra Booking đã phân công có trùng khoảng thời gian không.
    // Khoảng thời gian dùng quy tắc [startTime, endTime).
        @Query(
                value = """
                        SELECT CASE
                        WHEN EXISTS (
                                SELECT 1
                                FROM booking_assignments a
                                JOIN bookings b
                                ON b.booking_id = a.booking_id
                                WHERE a.employee_id = :employeeId
                                AND a.status = 'ASSIGNED'
                                AND b.status IN (:activeStatuses)
                                AND b.scheduled_time < :endTime
                                AND DATE_ADD(
                                b.scheduled_time,
                                INTERVAL b.duration_minutes MINUTE
                                ) > :startTime
                        )
                        THEN 1
                        ELSE 0
                        END
                        """,
                nativeQuery = true
        )
        Long existsOverlappingAssignedBooking(
                @Param("employeeId") Long employeeId,
                @Param("startTime") LocalDateTime startTime,
                @Param("endTime") LocalDateTime endTime,
                @Param("activeStatuses") List<String> activeStatuses
        );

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

    // Lấy các đơn hoàn thành của nhân viên theo thời gian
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

    // Lấy danh sách đơn được phân công theo khoảng thời gian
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


    // =====================================================
    // THỐNG KÊ CÔNG VIỆC DÀNH RIÊNG CHO STAFF
    // =====================================================

    /**
     * Lấy đơn Staff được phân công trong kỳ.
     * Thống kê theo assignedAt.
     */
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


    /**
     * Lấy đơn Staff đã hoàn thành trong kỳ.
     * Thống kê theo completedAt.
     */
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


        boolean existsByBooking_BookingId(
                Long bookingId
        );

        boolean existsByBooking_BookingIdAndStaffUserId(
                Long bookingId,
                Long staffUserId
        );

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
                @Param("to") LocalDateTime to
        );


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
                @Param("to") LocalDateTime to
        );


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
                @Param("to") LocalDateTime to
        );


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
                @Param("to") LocalDateTime to
        );


        @Query(value = """
                SELECT
                DATE_FORMAT(
                        b.completed_at,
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
                b.completed_at,
                '%Y-%m-%d'
                )
                """, nativeQuery = true)
        List<BookingChartRowDTO> findStaffDailyChart(
                @Param("staffUserId") Long staffUserId,
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );


        @Query(value = """
                SELECT
                DATE_FORMAT(
                        b.completed_at,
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
                b.completed_at,
                '%Y-%m'
                )
                """, nativeQuery = true)
        List<BookingChartRowDTO> findStaffMonthlyChart(
                @Param("staffUserId") Long staffUserId,
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );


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
                @Param("to") LocalDateTime to
        );

        @Query("""
                SELECT a
                FROM BookingAssignment a
                JOIN FETCH a.booking
                WHERE a.staffUserId = :staffUserId
                ORDER BY a.assignedAt DESC
                """)
        List<BookingAssignment> findStaffAssignmentsWithBooking(
                @Param("staffUserId") Long staffUserId
        );


}
