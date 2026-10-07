package com.payment_service.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;

@Repository
public interface OceanWalletTransactionRepository
        extends JpaRepository<OceanWalletTransaction, Long> {

    /*
     * =========================================================
     * LỊCH SỬ TẤT CẢ GIAO DỊCH
     * =========================================================
     */
    Page<OceanWalletTransaction>
    findByWalletIdOrderByCreatedAtDesc(
            Long walletId,
            Pageable pageable
    );

    /*
     * =========================================================
     * LỊCH SỬ THEO TRẠNG THÁI
     * =========================================================
     *
     * Dùng để lấy các giao dịch:
     *
     * SUCCESS
     * FAILED
     */
    Page<OceanWalletTransaction>
    findByWalletIdAndStatusInOrderByCreatedAtDesc(
            Long walletId,
            Collection<WalletTransactionStatus> statuses,
            Pageable pageable
    );

    /*
     * =========================================================
     * TÌM GIAO DỊCH THEO REFERENCE CODE
     * =========================================================
     */
    Optional<OceanWalletTransaction>
    findByReferenceCode(
            String referenceCode
    );

    /*
     * =========================================================
     * KIỂM TRA REFERENCE CODE ĐÃ TỒN TẠI
     * =========================================================
     */
    boolean existsByReferenceCode(
            String referenceCode
    );

    /*
     * =========================================================
     * CHỐNG WEBHOOK TRÙNG
     * =========================================================
     *
     * Mỗi giao dịch SePay chỉ được xử lý một lần.
     */
    boolean existsByExternalTransactionId(
            String externalTransactionId
    );

    /*
     * =========================================================
     * TÌM TOP UP PENDING ĐÃ QUÁ HẠN
     * =========================================================
     *
     * Scheduler sử dụng query này để tìm:
     *
     * transactionType = TOP_UP
     * status = PENDING
     * createdAt < thời điểm hết hạn
     */
    List<OceanWalletTransaction>
    findByTransactionTypeAndStatusAndCreatedAtBefore(
            WalletTransactionType transactionType,
            WalletTransactionStatus status,
            LocalDateTime createdAt
    );

    /*
     * =========================================================
     * LẤY TOP UP PENDING MỚI NHẤT CỦA MỘT VÍ
     * =========================================================
     *
     * Dùng cho:
     *
     * GET /api/wallet/top-up/pending
     */
    Optional<OceanWalletTransaction>
    findFirstByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
            Long walletId,
            WalletTransactionType transactionType,
            WalletTransactionStatus status
    );

    /*
     * =========================================================
     * LẤY TẤT CẢ TOP UP PENDING CỦA MỘT VÍ
     * =========================================================
     *
     * Dùng khi tạo phiên nạp mới:
     *
     * các phiên PENDING cũ
     * -> EXPIRED
     *
     * để mỗi ví chỉ giữ một phiên nạp tiền
     * đang chờ tại một thời điểm.
     */
    List<OceanWalletTransaction>
    findByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
            Long walletId,
            WalletTransactionType transactionType,
            WalletTransactionStatus status
    );
}