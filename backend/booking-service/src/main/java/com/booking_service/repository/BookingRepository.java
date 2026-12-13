
package com.booking_service.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.booking_service.dto.AdminBookingCountRowDTO;
import com.booking_service.dto.AdminBookingListItemDTO;
import com.booking_service.dto.BookingChartRowDTO;
import com.booking_service.dto.BookingCountRowDTO;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.ServiceBookingCountDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;

import jakarta.persistence.LockModeType;

@Repository
public interface BookingRepository
        extends JpaRepository<Booking, Long> {

    // ============================================================
    // TRUY VẤN ĐƠN DỊCH VỤ
    // ============================================================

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

    List<Booking> findByProviderIdOrderByCreatedAtDesc(
            Long providerId);

    // ============================================================
    // DANH SÁCH ĐƠN DỊCH VỤ CỦA KHÁCH HÀNG
    // ============================================================

    // Lấy danh sách đơn theo thời gian cập nhật gần nhất.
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
    List<Booking> findCustomerBookingsOrderByLatestUpdate(
            @Param("customerId") Long customerId);

    // Phân trang danh sách đơn theo thời gian cập nhật gần nhất.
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

    // ============================================================
    // DANH SÁCH ĐƠN DỊCH VỤ CỦA NHÀ CUNG CẤP
    // ============================================================

    // Chỉ lấy các đơn đủ điều kiện hiển thị cho nhà cung cấp.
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

    // ============================================================
    // KIỂM TRA TRẠNG THÁI ĐƠN DỊCH VỤ
    // ============================================================

    // Kiểm tra nhà cung cấp có đơn thuộc các trạng thái chỉ định.
    boolean existsByProviderIdAndStatusIn(
            Long providerId,
            List<BookingStatus> statuses);

    /*
     * Kiểm tra nhà cung cấp đang bận khi tiếp nhận đơn đặt ngay.
     *
     * INSTANT:
     * Được xem là bận từ các trạng thái thực hiện được chỉ định.
     *
     * SCHEDULED:
     * Chỉ được xem là bận khi bắt đầu di chuyển hoặc thực hiện đơn.
     */
    @Query("""
            SELECT CASE
                WHEN COUNT(b) > 0 THEN true
                ELSE false
            END

            FROM Booking b

            WHERE b.providerId = :providerId

              AND (
                  (
                      b.bookingType =
                          com.booking_service.entity.BookingType.INSTANT

                      AND b.status IN :statuses
                  )

                  OR

                  (
                      b.bookingType =
                          com.booking_service.entity.BookingType.SCHEDULED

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

    // ============================================================
    // KHÓA ĐƠN DỊCH VỤ KHI CẬP NHẬT
    // ============================================================

    // Khóa bản ghi để tránh cập nhật đồng thời trạng thái đơn.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT booking
            FROM Booking booking
            WHERE booking.bookingId = :bookingId
            """)
    Optional<Booking> findByIdForUpdate(
            @Param("bookingId") Long bookingId);

    // ============================================================
    // KIỂM TRA TRÙNG LỊCH ĐẶT TRƯỚC
    // ============================================================

    // Kiểm tra khoảng thời gian thực hiện giữa các đơn đặt trước.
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

    // Kiểm tra đơn đặt ngay có trùng với lịch đặt trước đã xác nhận.
    @Query("""
            SELECT CASE
                WHEN COUNT(b) > 0 THEN true
                ELSE false
            END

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

    // ============================================================
    // KIỂM TRA ĐƠN QUÁ HẠN PHẢN HỒI
    // ============================================================

    // Lấy các đơn đang chờ xác nhận đã hết thời hạn phản hồi.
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
            Pageable pageable);

    // ============================================================
    // THỐNG KÊ ĐƠN DỊCH VỤ CỦA NHÀ CUNG CẤP
    // ============================================================

    // Đếm tổng số đơn theo trạng thái.
    long countByProviderIdAndStatus(
            Long providerId,
            BookingStatus status);

    // Đếm số đơn hoàn thành trong khoảng thời gian chỉ định.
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

    // Tính tổng giá trị các đơn hoàn thành trong kỳ.
    @Query("""
            SELECT COALESCE(SUM(b.totalPrice), 0)
            FROM Booking b

            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            """)
    BigDecimal sumCompletedBookingValueForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Lấy danh sách đơn hoàn thành trong kỳ.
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

    // Tổng hợp số lượng và giá trị đơn hoàn thành.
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
            @Param("to") LocalDateTime to);

    // ============================================================
    // BIỂU ĐỒ GIÁ TRỊ ĐƠN DỊCH VỤ CỦA NHÀ CUNG CẤP
    // ============================================================

    // Tổng hợp giá trị đơn hoàn thành theo ngày nghiệp vụ.
    @Query(value = """
            SELECT
                DATE_FORMAT(
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        completed_at
                    ),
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
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    completed_at
                ),
                '%Y-%m-%d'
            )
            """, nativeQuery = true)
    List<BookingChartRowDTO> findProviderDailyRevenue(
            @Param("providerId") Long providerId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("offsetSeconds") long offsetSeconds);

    // Tổng hợp giá trị đơn hoàn thành theo tháng nghiệp vụ.
    @Query(value = """
            SELECT
                DATE_FORMAT(
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        completed_at
                    ),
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
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    completed_at
                ),
                '%Y-%m'
            )
            """, nativeQuery = true)
    List<BookingChartRowDTO> findProviderMonthlyRevenue(
            @Param("providerId") Long providerId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("offsetSeconds") long offsetSeconds);

    // ============================================================
    // THỐNG KÊ ĐƠN DỊCH VỤ CỦA KHÁCH HÀNG
    // ============================================================

    // Đếm số đơn của khách hàng theo trạng thái.
    long countByCustomerIdAndStatus(
            Long customerId,
            BookingStatus status);

    // Tính tổng chi tiêu của khách hàng.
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

    // Đếm số lần khách hàng sử dụng từng dịch vụ.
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
            @Param("status") BookingStatus status);

    // Tổng hợp số đơn và giá trị thanh toán của khách hàng.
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
            @Param("paymentStatus") PaymentStatus paymentStatus);

    // ============================================================
    // TÌM KIẾM VÀ QUẢN LÝ ĐƠN DỊCH VỤ
    // ============================================================

    /*
     * Tìm kiếm đơn theo trạng thái, loại đơn, thanh toán và từ khóa.
     *
     * Khoảng from/to được chuyển sang múi giờ lưu trữ tại Service
     * trước khi thực hiện truy vấn.
     */
    @Query(value = """
            SELECT b
            FROM Booking b

            WHERE (:status IS NULL OR b.status = :status)

              AND (
                  :bookingType IS NULL
                  OR b.bookingType = :bookingType
              )

              AND (
                  :paymentStatus IS NULL
                  OR b.paymentStatus = :paymentStatus
              )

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
            """, countQuery = """
            SELECT COUNT(b)
            FROM Booking b

            WHERE (:status IS NULL OR b.status = :status)

              AND (
                  :bookingType IS NULL
                  OR b.bookingType = :bookingType
              )

              AND (
                  :paymentStatus IS NULL
                  OR b.paymentStatus = :paymentStatus
              )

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
            """)
    Page<Booking> searchForAdmin(
            @Param("status") BookingStatus status,
            @Param("bookingType") BookingType bookingType,
            @Param("paymentStatus") PaymentStatus paymentStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("keyword") String keyword,
            Pageable pageable);

    // Truy vấn danh sách đơn dưới dạng DTO quản trị.
    @Query(value = """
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

              AND (
                  :bookingType IS NULL
                  OR b.bookingType = :bookingType
              )

              AND (
                  :paymentStatus IS NULL
                  OR b.paymentStatus = :paymentStatus
              )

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
            """, countQuery = """
            SELECT COUNT(b)
            FROM Booking b

            WHERE (:status IS NULL OR b.status = :status)

              AND (
                  :bookingType IS NULL
                  OR b.bookingType = :bookingType
              )

              AND (
                  :paymentStatus IS NULL
                  OR b.paymentStatus = :paymentStatus
              )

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
            """)
    Page<AdminBookingListItemDTO> searchAdminBookingItems(
            @Param("status") BookingStatus status,
            @Param("bookingType") BookingType bookingType,
            @Param("paymentStatus") PaymentStatus paymentStatus,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("keyword") String keyword,
            Pageable pageable);

    // ============================================================
    // THỐNG KÊ ĐƠN DỊCH VỤ DÀNH CHO QUẢN TRỊ VIÊN
    // ============================================================

    // Lấy thời gian tạo và trạng thái đơn trong kỳ thống kê.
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
            @Param("to") LocalDateTime to);

    // Đếm số đơn được tạo trong khoảng thời gian lưu trữ.
    long countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            LocalDateTime from,
            LocalDateTime to);

    /*
     * Thống kê đơn theo ngày nghiệp vụ.
     *
     * from/to: khoảng thời gian theo múi giờ lưu trữ.
     * offsetSeconds: độ lệch giữa múi giờ lưu trữ và nghiệp vụ.
     *
     * Chỉ chuyển đổi múi giờ khi phân nhóm dữ liệu.
     * Giữ nguyên cột created_at trong điều kiện lọc.
     */
    @Query(value = """
            SELECT
                DATEDIFF(
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        created_at
                    ),
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        :from
                    )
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
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    created_at
                ),
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    :from
                )
            )
            """, nativeQuery = true)
    List<AdminBookingCountRowDTO> summarizeAdminBookingsByDay(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("offsetSeconds") long offsetSeconds);

    /*
     * Thống kê đơn theo tháng nghiệp vụ.
     *
     * Chuyển thời điểm tạo đơn sang múi giờ nghiệp vụ
     * trước khi xác định tháng thống kê.
     */
    @Query(value = """
            SELECT
                MONTH(
                    TIMESTAMPADD(
                        SECOND,
                        :offsetSeconds,
                        created_at
                    )
                ) - 1 AS bucketIndex,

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

            GROUP BY MONTH(
                TIMESTAMPADD(
                    SECOND,
                    :offsetSeconds,
                    created_at
                )
            ) - 1
            """, nativeQuery = true)
    List<AdminBookingCountRowDTO> summarizeAdminBookingsByMonth(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("offsetSeconds") long offsetSeconds);
}
