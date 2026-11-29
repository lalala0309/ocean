package com.payment_service.repository;

import com.payment_service.entity.ProviderPayout;
import com.payment_service.enums.ProviderPayoutStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.List;
import com.payment_service.dto.PayoutRevenueRow;

@Repository
public interface ProviderPayoutRepository
        extends JpaRepository<ProviderPayout, Long> {

    // Kiểm tra đơn này đã có payout chưa (chống trả trùng).
    boolean existsByBookingId(Long bookingId);

    Optional<ProviderPayout> findByBookingId(Long bookingId);

    // Danh sách khoản nhận của một provider, mới nhất trước.
    Page<ProviderPayout> findByProviderIdOrderByCreatedAtDesc(
            Long providerId,
            Pageable pageable
    );

    // Tổng tiền provider đã nhận (chỉ tính payout đã COMPLETED).
    @Query("""
        SELECT COALESCE(SUM(p.netAmount), 0)
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.status = :status
    """)
    BigDecimal sumNetAmountByProviderIdAndStatus(
            @Param("providerId") Long providerId,
            @Param("status") ProviderPayoutStatus status
    );

    // Danh sách khoản nhận của provider trong một khoảng thời gian.
    @Query("""
        SELECT p
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.createdAt >= :from
          AND p.createdAt < :to
        ORDER BY p.createdAt DESC
    """)
    Page<ProviderPayout> findByProviderIdAndPeriod(
            @Param("providerId") Long providerId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            Pageable pageable
    );

    // Tổng tiền đã nhận trong một khoảng thời gian.
    @Query("""
        SELECT COALESCE(SUM(p.netAmount), 0)
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.status = :status
          AND p.createdAt >= :from
          AND p.createdAt < :to
    """)
    BigDecimal sumNetAmountInPeriod(
            @Param("providerId") Long providerId,
            @Param("status") ProviderPayoutStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );
    
    // Tiền sàn đã chuyển vào ví (đơn online): tổng net.
    @Query("""
        SELECT COALESCE(SUM(p.netAmount), 0)
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.status = :status
          AND (p.paymentMethod IS NULL OR p.paymentMethod <> 'CASH')
          AND p.createdAt >= :from
          AND p.createdAt < :to
    """)
    BigDecimal sumOnlineNetInPeriod(
            @Param("providerId") Long providerId,
            @Param("status") ProviderPayoutStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    // Phí sàn của đơn online.
    @Query("""
        SELECT COALESCE(SUM(p.platformFee), 0)
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.status = :status
          AND (p.paymentMethod IS NULL OR p.paymentMethod <> 'CASH')
          AND p.createdAt >= :from
          AND p.createdAt < :to
    """)
    BigDecimal sumOnlineFeeInPeriod(
            @Param("providerId") Long providerId,
            @Param("status") ProviderPayoutStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    // Tiền mặt thợ đã thu (tổng tiền đơn).
    @Query("""
        SELECT COALESCE(SUM(p.grossAmount), 0)
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.status = :status
          AND p.paymentMethod = 'CASH'
          AND p.createdAt >= :from
          AND p.createdAt < :to
    """)
    BigDecimal sumCashGrossInPeriod(
            @Param("providerId") Long providerId,
            @Param("status") ProviderPayoutStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    // Phí sàn của đơn tiền mặt (trừ vào ví).
    @Query("""
        SELECT COALESCE(SUM(p.platformFee), 0)
        FROM ProviderPayout p
        WHERE p.providerId = :providerId
          AND p.status = :status
          AND p.paymentMethod = 'CASH'
          AND p.createdAt >= :from
          AND p.createdAt < :to
    """)
    BigDecimal sumCashFeeInPeriod(
            @Param("providerId") Long providerId,
            @Param("status") ProviderPayoutStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    // Lấy các khoản đã quyết toán trong một khoảng, để cộng doanh thu.
    @Query("""
        SELECT new com.payment_service.dto.PayoutRevenueRow(
            p.completedAt, p.grossAmount, p.platformFee)
        FROM ProviderPayout p
        WHERE p.status = :status
          AND p.completedAt >= :from
          AND p.completedAt < :to
    """)
    List<PayoutRevenueRow> findRevenueRows(
            @Param("status") ProviderPayoutStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );
}