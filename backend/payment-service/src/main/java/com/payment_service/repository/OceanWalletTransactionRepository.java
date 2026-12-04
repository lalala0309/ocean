package com.payment_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;

import jakarta.persistence.LockModeType;

@Repository
public interface OceanWalletTransactionRepository
        extends JpaRepository<
                OceanWalletTransaction,
                Long
        > {

    /*
     * =========================================================
     * TRANSACTION HISTORY
     * =========================================================
     *
     * Lấy lịch sử giao dịch của wallet
     * theo thời gian mới nhất.
     */
    Page<OceanWalletTransaction>
    findByWalletIdOrderByCreatedAtDesc(
            Long walletId,
            Pageable pageable
    );

    /*
     * =========================================================
     * CHECK REFERENCE CODE
     * =========================================================
     */
    boolean existsByReferenceCode(
            String referenceCode
    );

    /*
     * =========================================================
     * CHECK EXTERNAL TRANSACTION ID
     * =========================================================
     *
     * Dùng chống xử lý trùng webhook / IPN.
     */
    boolean existsByExternalTransactionId(
            String externalTransactionId
    );

    /*
     * =========================================================
     * FIND BY REFERENCE CODE
     * =========================================================
     *
     * Top-up service đang sử dụng method này.
     */
    Optional<OceanWalletTransaction>
    findByReferenceCode(
            String referenceCode
    );

    /*
     * =========================================================
     * FIND TRANSACTIONS BY:
     *
     * walletId
     * transactionType
     * status
     *
     * ORDER BY createdAt DESC
     * =========================================================
     *
     * Top-up service đang sử dụng method này.
     */
    List<OceanWalletTransaction>
    findByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
            Long walletId,
            WalletTransactionType transactionType,
            WalletTransactionStatus status
    );

    /*
     * =========================================================
     * FIND FIRST PENDING TRANSACTION
     * =========================================================
     *
     * Withdraw đang sử dụng method này để:
     *
     * một wallet chỉ có tối đa
     * một WITHDRAW PENDING.
     */
    Optional<OceanWalletTransaction>
    findFirstByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
            Long walletId,
            WalletTransactionType transactionType,
            WalletTransactionStatus status
    );

    /*
     * =========================================================
     * FIND EXPIRED TRANSACTIONS
     * =========================================================
     *
     * OceanWalletTopUpExpirationScheduler
     * đang sử dụng method này.
     */
    List<OceanWalletTransaction>
    findByTransactionTypeAndStatusAndCreatedAtBefore(
            WalletTransactionType transactionType,
            WalletTransactionStatus status,
            LocalDateTime createdAt
    );

    /*
     * =========================================================
     * FIND BY REFERENCE CODE + PESSIMISTIC LOCK
     * =========================================================
     *
     * Dùng khi webhook/IPN xử lý transaction.
     *
     * Mục đích:
     *
     * - tránh hai webhook cùng xử lý
     * - tránh transaction SUCCESS hai lần
     * - tránh double balance update
     */
    @Lock(
            LockModeType.PESSIMISTIC_WRITE
    )
    @Query("""
            SELECT transaction
            FROM OceanWalletTransaction transaction
            WHERE transaction.referenceCode = :referenceCode
            """)
    Optional<OceanWalletTransaction>
    findByReferenceCodeForUpdate(
            @Param("referenceCode")
            String referenceCode
    );

    /*
     * Dùng cho đối soát rút tiền: chỉ lấy giao dịch trong khoảng
     * [from, to), để database lọc thay vì Java.
     */
    @Query("""
            SELECT t
            FROM OceanWalletTransaction t
            WHERE t.transactionType = :transactionType
              AND t.status = :status
              AND t.createdAt >= :from
              AND t.createdAt < :to
            ORDER BY t.createdAt DESC
            """)
    List<OceanWalletTransaction> findByTypeAndStatusAndCreatedAtRange(
            @Param("transactionType") WalletTransactionType transactionType,
            @Param("status") WalletTransactionStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );
}