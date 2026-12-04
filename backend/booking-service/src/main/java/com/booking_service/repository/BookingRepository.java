package com.booking_service.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.booking_service.dto.BookingCountRowDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.BookingChartRowDTO;
import jakarta.persistence.LockModeType;
import com.booking_service.dto.AdminBookingCountRowDTO;
import com.booking_service.dto.AdminBookingListItemDTO;
import com.booking_service.dto.ServiceBookingCountDTO;
@Repository
public interface BookingRepository
        extends JpaRepository<Booking, Long> {

    List<Booking> findByCustomerId(Long customerId);

    List<Booking> findByProviderId(Long providerId);

    List<Booking> findByServiceId(Long serviceId);

    List<Booking> findByStatus(BookingStatus status);

    List<Booking> findByCustomerIdAndStatus(
            Long customerId,
            BookingStatus status);

    List<Booking> findByProviderIdAndStatus(
            Long providerId,
            BookingStatus status);

    List<Booking> findByScheduledTimeBetween(
            LocalDateTime start,
            LocalDateTime end);

    List<Booking> findByCustomerIdOrderByCreatedAtDesc(
            Long customerId);

    // =====================================================
    // DANH SÁCH ĐƠN KHÁCH HÀNG - CẬP NHẬT MỚI NHẤT
    // =====================================================
    @EntityGraph(attributePaths = "cancellation")
    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.customerId = :customerId
            ORDER BY
            COALESCE(b.updatedAt, b.completedAt, b.createdAt) DESC,
            b.bookingId DESC
            """)
    List<Booking> findCustomerBookingsOrderByLatestUpdate(
            @Param("customerId") Long customerId);

    List<Booking> findByProviderIdOrderByCreatedAtDesc(
            Long providerId);

    @EntityGraph(attributePaths = "cancellation")
    @Query("""
            SELECT booking
            FROM Booking booking
            WHERE booking.providerId = :providerId

            AND booking.status <>
                    com.booking_service.entity.BookingStatus.PENDING_PAYMENT

            AND (
                    LOWER(booking.paymentMethod) IN ('cash', 'cod')
                    OR booking.paymentStatus = :paidStatus
            )

            ORDER BY booking.createdAt DESC
            """)
    List<Booking> findVisibleBookingsForProvider(
            @Param("providerId") Long providerId,
            @Param("paidStatus") PaymentStatus paidStatus);

    // =========================================================
    // KIỂM TRA TRẠNG THÁI BOOKING
    // GIỮ NGUYÊN HÀM CŨ
    // =========================================================

    boolean existsByProviderIdAndStatusIn(
            Long providerId,
            List<BookingStatus> statuses);

    // =========================================================
    // KIỂM TRA PROVIDER ĐANG BẬN CHO ĐẶT NGAY
    //
    // INSTANT:
    // - CONFIRMED trở đi -> bận
    // - Đã kết thúc -> không bận
    //
    // SCHEDULED:
    // - CONFIRMED -> chưa xem là đang thực hiện
    // - ON_THE_WAY trở đi -> bận
    // - Đã kết thúc -> không bận
    //
    // Chỉ đọc dữ liệu, không thay đổi Booking
    // =========================================================

    @Query("""
            SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
            FROM Booking b
            WHERE b.providerId = :providerId
              AND (
                  (
                      b.bookingType = com.booking_service.entity.BookingType.INSTANT
                      AND b.status IN :statuses
                  )
                  OR
                  (
                      b.bookingType = com.booking_service.entity.BookingType.SCHEDULED
                      AND b.status IN (
                          com.booking_service.entity.BookingStatus.ON_THE_WAY,
                          com.booking_service.entity.BookingStatus.ARRIVAL_CONFIRMING,
                          com.booking_service.entity.BookingStatus.ARRIVED,
                          com.booking_service.entity.BookingStatus.IN_PROGRESS,
                          com.booking_service.entity.BookingStatus.COMPLETION_CONFIRMING
                      )
                  )
              )
            """)
    boolean existsActiveBookingForInstantAvailability(
            @Param("providerId") Long providerId,
            @Param("statuses") List<BookingStatus> statuses);

    // =========================================================
    // KHÓA BOOKING KHI XÁC NHẬN
    // GIỮ NGUYÊN
    // =========================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT booking
            FROM Booking booking
            WHERE booking.bookingId = :bookingId
            """)
    Optional<Booking> findByIdForUpdate(
            @Param("bookingId") Long bookingId);

    // =========================================================
    // THỐNG KÊ BOOKING HOÀN THÀNH
    // GIỮ NGUYÊN
    // =========================================================

    @Query("""
            SELECT COUNT(b)
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            """)
    Long countCompletedBookingsForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    @Query("""
            SELECT COALESCE(SUM(b.totalPrice), 0)
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            """)
    java.math.BigDecimal sumCompletedBookingValueForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            ORDER BY b.completedAt DESC
            """)
    List<Booking> findCompletedBookingsForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);
    // =========================================================
    // KIỂM TRA TRÙNG LỊCH SCHEDULED
    // =========================================================

    @Query("""
            SELECT COUNT(b)
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.bookingId <> :bookingId
              AND b.bookingType =
                  com.booking_service.entity.BookingType.SCHEDULED
              AND b.status IN :statuses
              AND b.scheduledTime < :endTime
              AND FUNCTION(
                  'TIMESTAMPADD',
                  MINUTE,
                  b.durationMinutes,
                  b.scheduledTime
              ) > :startTime
            """)
    Long countOverlappingScheduledBookings(
            @Param("providerId") Long providerId,
            @Param("bookingId") Long bookingId,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime,
            @Param("statuses") List<BookingStatus> statuses);

    // =========================================================
    // KIEM TRA SCHEDULED TRUNG VOI INSTANT
    // Kiem tra giao nhau cua TOAN BO khoang thoi gian.
    // =========================================================

    @Query("""
            SELECT CASE WHEN COUNT(b) > 0
                THEN true ELSE false END
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.bookingType =
                  com.booking_service.entity.BookingType.SCHEDULED
              AND b.status =
                  com.booking_service.entity.BookingStatus.CONFIRMED
              AND b.scheduledTime < :endTime
              AND FUNCTION(
                  'TIMESTAMPADD',
                  MINUTE,
                  b.durationMinutes,
                  b.scheduledTime
              ) > :startTime
            """)
    boolean existsConfirmedScheduledConflictWithInstant(
            @Param("providerId") Long providerId,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime);

    // =========================================================
    // ĐẾM ĐƠN HOÀN THÀNH CỦA PROVIDER
    // BỔ SUNG TỪ NHÁNH THAOVY
    // =========================================================

    long countByProviderIdAndStatus(
            Long providerId,
            BookingStatus status);

    @Query(value = """
            SELECT b
            FROM Booking b
            WHERE (:status IS NULL OR b.status = :status)
            AND (:bookingType IS NULL OR b.bookingType = :bookingType)
            AND (:paymentStatus IS NULL OR b.paymentStatus = :paymentStatus)
            AND (:from IS NULL OR b.createdAt >= :from)
            AND (:to IS NULL OR b.createdAt < :to)
            AND (:keyword IS NULL
            OR LOWER(b.customerName) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR b.customerPhone LIKE CONCAT('%', :keyword, '%')
            OR CAST(b.bookingId AS string) = :keyword)
            """, countQuery = """
            SELECT COUNT(b)
            FROM Booking b
            WHERE (:status IS NULL OR b.status = :status)
            AND (:bookingType IS NULL OR b.bookingType = :bookingType)
            AND (:paymentStatus IS NULL OR b.paymentStatus = :paymentStatus)
            AND (:from IS NULL OR b.createdAt >= :from)
            AND (:to IS NULL OR b.createdAt < :to)
            AND (:keyword IS NULL
            OR LOWER(b.customerName) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR b.customerPhone LIKE CONCAT('%', :keyword, '%')
            OR CAST(b.bookingId AS string) = :keyword)
            """)
    Page<Booking> searchForAdmin(
            @Param("status") BookingStatus status,
            @Param("bookingType") BookingType bookingType,
            @Param("paymentStatus") PaymentStatus paymentStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("keyword") String keyword,
            Pageable pageable);

        @Query("""
                SELECT new com.booking_service.dto.BookingCountRowDTO(
                b.createdAt,
                b.status
                )
                FROM Booking b
                WHERE b.createdAt >= :from
                AND b.createdAt < :to
                """)
        List<BookingCountRowDTO> findCountRows(
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );

    long countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            LocalDateTime from,
            LocalDateTime to);

    @Query("""
            SELECT b.bookingId
            FROM Booking b
            WHERE b.status =
                    com.booking_service.entity.BookingStatus.PENDING
            AND b.responseDeadline IS NOT NULL
            AND b.responseDeadline <= :now
            ORDER BY b.responseDeadline ASC
            """)
    List<Long> findPendingResponseTimeoutIds(
            @Param("now") LocalDateTime now,
            org.springframework.data.domain.Pageable pageable);

    // =====================================================
    // CUSTOMER BOOKING STATISTICS
    // =====================================================

    long countByCustomerIdAndStatus(
            Long customerId,
            BookingStatus status);

    // =====================================================
    // CUSTOMER TOTAL SPENDING
    // =====================================================

    @Query("""
            SELECT SUM(b.totalPrice)
            FROM Booking b
            WHERE b.customerId = :customerId
            AND b.status = :status
            AND b.paymentStatus = :paymentStatus
            """)
    BigDecimal sumCustomerTotalSpending(

            @Param("customerId") Long customerId,

            @Param("status") BookingStatus status,

            @Param("paymentStatus") PaymentStatus paymentStatus);


    @EntityGraph(attributePaths = "cancellation")
    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.customerId = :customerId
            ORDER BY
                    COALESCE(
                    b.updatedAt,
                    b.completedAt,
                    b.createdAt
                    ) DESC,
                    b.bookingId DESC
            """)
    Page<Booking> findCustomerBookingsPage(
            @Param("customerId") Long customerId,
            Pageable pageable);


        @Query("""
                SELECT new com.booking_service.dto.BookingValueSummaryDTO(
                COUNT(b),
                SUM(b.totalPrice)
                )
                FROM Booking b
                WHERE b.providerId = :providerId
                AND b.status = :status
                AND b.completedAt >= :from
                AND b.completedAt < :to
                """)
        BookingValueSummaryDTO findCompletedBookingSummary(
                @Param("providerId") Long providerId,
                @Param("status") BookingStatus status,
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );

        @Query(value = """
                SELECT
                DATE_FORMAT(
                        completed_at,
                        '%Y-%m-%d'
                ) AS period,
                COUNT(*) AS bookingCount,
                COALESCE(
                        SUM(total_price),
                        0
                ) AS bookingValue
                FROM bookings
                WHERE provider_id = :providerId
                AND status = 'COMPLETED'
                AND completed_at >= :from
                AND completed_at < :to
                GROUP BY DATE_FORMAT(
                completed_at,
                '%Y-%m-%d'
                )
                """, nativeQuery = true)
        List<BookingChartRowDTO> findProviderDailyRevenue(
                @Param("providerId") Long providerId,
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );


        @Query(value = """
                SELECT
                DATE_FORMAT(
                        completed_at,
                        '%Y-%m'
                ) AS period,
                COUNT(*) AS bookingCount,
                COALESCE(
                        SUM(total_price),
                        0
                ) AS bookingValue
                FROM bookings
                WHERE provider_id = :providerId
                AND status = 'COMPLETED'
                AND completed_at >= :from
                AND completed_at < :to
                GROUP BY DATE_FORMAT(
                completed_at,
                '%Y-%m'
                )
                """, nativeQuery = true)
        List<BookingChartRowDTO> findProviderMonthlyRevenue(
                @Param("providerId") Long providerId,
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );


        @Query(value = """
                SELECT
                DATEDIFF(
                        created_at,
                        :from
                ) AS bucketIndex,
                COUNT(*) AS totalCount,
                COUNT(
                        CASE
                        WHEN status = 'COMPLETED'
                        THEN 1
                        END
                ) AS completedCount,
                COUNT(
                        CASE
                        WHEN status = 'CANCELLED'
                        THEN 1
                        END
                ) AS cancelledCount
                FROM bookings
                WHERE created_at >= :from
                AND created_at < :to
                GROUP BY DATEDIFF(
                created_at,
                :from
                )
                """, nativeQuery = true)
        List<AdminBookingCountRowDTO> summarizeAdminBookingsByDay(
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );


        @Query(value = """
                SELECT
                MONTH(created_at) - 1 AS bucketIndex,
                COUNT(*) AS totalCount,
                COUNT(
                        CASE
                        WHEN status = 'COMPLETED'
                        THEN 1
                        END
                ) AS completedCount,
                COUNT(
                        CASE
                        WHEN status = 'CANCELLED'
                        THEN 1
                        END
                ) AS cancelledCount
                FROM bookings
                WHERE created_at >= :from
                AND created_at < :to
                GROUP BY MONTH(created_at) - 1
                """, nativeQuery = true)
        List<AdminBookingCountRowDTO> summarizeAdminBookingsByMonth(
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to
        );

        @Query(
                value = """
                        SELECT new com.booking_service.dto.AdminBookingListItemDTO(
                        b.bookingId,
                        b.customerName,
                        b.customerPhone,
                        b.providerId,
                        NULL,
                        b.serviceName,
                        b.packageName,
                        b.scheduledTime,
                        b.bookingType,
                        b.paymentMethod,
                        b.paymentStatus,
                        b.status,
                        b.totalPrice,
                        b.createdAt
                        )
                        FROM Booking b
                        WHERE (:status IS NULL OR b.status = :status)
                        AND (:bookingType IS NULL OR b.bookingType = :bookingType)
                        AND (:paymentStatus IS NULL OR b.paymentStatus = :paymentStatus)
                        AND (:from IS NULL OR b.createdAt >= :from)
                        AND (:to IS NULL OR b.createdAt < :to)
                        AND (
                        :keyword IS NULL
                        OR LOWER(b.customerName)
                                LIKE LOWER(CONCAT('%', :keyword, '%'))
                        OR b.customerPhone
                                LIKE CONCAT('%', :keyword, '%')
                        OR CAST(b.bookingId AS string) = :keyword
                        )
                        """,
                countQuery = """
                        SELECT COUNT(b)
                        FROM Booking b
                        WHERE (:status IS NULL OR b.status = :status)
                        AND (:bookingType IS NULL OR b.bookingType = :bookingType)
                        AND (:paymentStatus IS NULL OR b.paymentStatus = :paymentStatus)
                        AND (:from IS NULL OR b.createdAt >= :from)
                        AND (:to IS NULL OR b.createdAt < :to)
                        AND (
                        :keyword IS NULL
                        OR LOWER(b.customerName)
                                LIKE LOWER(CONCAT('%', :keyword, '%'))
                        OR b.customerPhone
                                LIKE CONCAT('%', :keyword, '%')
                        OR CAST(b.bookingId AS string) = :keyword
                        )
                        """
        )
        Page<AdminBookingListItemDTO> searchAdminBookingItems(
                @Param("status") BookingStatus status,
                @Param("bookingType") BookingType bookingType,
                @Param("paymentStatus") PaymentStatus paymentStatus,
                @Param("from") LocalDateTime from,
                @Param("to") LocalDateTime to,
                @Param("keyword") String keyword,
                Pageable pageable
        );


        @Query("""
                SELECT new com.booking_service.dto.ServiceBookingCountDTO(
                b.serviceId,
                COUNT(b)
                )
                FROM Booking b
                WHERE b.customerId = :customerId
                AND b.status = :status
                GROUP BY b.serviceId
                """)
        List<ServiceBookingCountDTO> countCustomerBookingsByService(
                @Param("customerId") Long customerId,
                @Param("status") BookingStatus status
        );


        @Query("""
                SELECT new com.booking_service.dto.BookingValueSummaryDTO(
                COUNT(b),
                SUM(
                        CASE
                        WHEN b.paymentStatus = :paymentStatus
                        THEN b.totalPrice
                        ELSE 0
                        END
                )
                )
                FROM Booking b
                WHERE b.customerId = :customerId
                AND b.status = :status
                """)
        BookingValueSummaryDTO summarizeCustomerActivity(
                @Param("customerId") Long customerId,
                @Param("status") BookingStatus status,
                @Param("paymentStatus") PaymentStatus paymentStatus
        );
}
