package com.payment_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletWithdrawRequestDTO;
import com.payment_service.dto.OceanWalletWithdrawResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletBankAccount;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.WalletStatus;
import com.payment_service.enums.WalletTransactionSource;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;
import com.payment_service.repository.OceanWalletBankAccountRepository;
import com.payment_service.repository.OceanWalletRepository;
import com.payment_service.repository.OceanWalletTransactionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletWithdrawTransactionService {

    private static final BigDecimal MIN_WITHDRAW =
            new BigDecimal("10000");

    private static final BigDecimal MAX_WITHDRAW =
            new BigDecimal("50000000");

    private final OceanWalletService oceanWalletService;

    private final OceanWalletRepository walletRepository;

    private final OceanWalletBankAccountRepository
            bankAccountRepository;

    private final OceanWalletTransactionRepository
            transactionRepository;

    private final PaymentNotificationOutboxService paymentNotificationOutboxService;

    private final PasswordEncoder passwordEncoder;

    /*
     * =========================================================
     * CREATE WITHDRAW PENDING
     * =========================================================
     */
    @Transactional
    public OceanWalletTransaction createPendingWithdraw(
            Long authId,
            OceanWalletWithdrawRequestDTO requestDTO
    ) {

        if (requestDTO == null) {
            throw new IllegalArgumentException(
                    "Thông tin rút tiền không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 1. LẤY WALLET
         * =====================================================
         */
        OceanWallet currentWallet =
                oceanWalletService.getWalletEntity(
                        authId
                );

        /*
         * =====================================================
         * 2. LOCK WALLET
         * =====================================================
         */
        OceanWallet wallet =
                walletRepository
                        .findByWalletIdForUpdate(
                                currentWallet.getWalletId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy ví OceanPay"
                                        )
                        );

        /*
         * =====================================================
         * 3. WALLET ACTIVE
         * =====================================================
         */
        if (
                wallet.getStatus()
                        != WalletStatus.ACTIVE
        ) {
            throw new IllegalArgumentException(
                    "OceanPay chưa được kích hoạt hoặc đang bị khóa"
            );
        }

        /*
         * =====================================================
         * 4. PIN
         * =====================================================
         */
        if (
                wallet.getPinHash() == null
                        || wallet
                        .getPinHash()
                        .isBlank()
        ) {
            throw new IllegalStateException(
                    "OceanPay chưa thiết lập PIN"
            );
        }

        if (
                requestDTO.getPin() == null
                        || !passwordEncoder.matches(
                        requestDTO.getPin(),
                        wallet.getPinHash()
                )
        ) {
            throw new IllegalArgumentException(
                    "PIN OceanPay không chính xác"
            );
        }

        /*
         * =====================================================
         * 5. AMOUNT
         * =====================================================
         */
        BigDecimal amount =
                requestDTO.getAmount();

        validateAmount(amount);

        /*
         * =====================================================
         * 6. CHỈ CHO 1 WITHDRAW PENDING
         * =====================================================
         */
        boolean hasPendingWithdraw =
                transactionRepository
                        .findFirstByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
                                wallet.getWalletId(),
                                WalletTransactionType.WITHDRAW,
                                WalletTransactionStatus.PENDING
                        )
                        .isPresent();

        if (hasPendingWithdraw) {
            throw new IllegalArgumentException(
                    "Bạn đang có một giao dịch rút tiền chờ xử lý"
            );
        }

        /*
         * =====================================================
         * 7. BANK ACCOUNT
         * =====================================================
         */
        Long bankAccountId =
                requestDTO.getBankAccountId();

        if (
                bankAccountId == null
                        || bankAccountId <= 0
        ) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn tài khoản ngân hàng"
            );
        }

        OceanWalletBankAccount bankAccount =
                bankAccountRepository
                        .findByBankAccountIdAndWalletId(
                                bankAccountId,
                                wallet.getWalletId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Tài khoản ngân hàng không thuộc ví OceanPay hiện tại"
                                        )
                        );

        if (
                !Boolean.TRUE.equals(
                        bankAccount.getActive()
                )
        ) {
            throw new IllegalArgumentException(
                    "Tài khoản ngân hàng đã được hủy liên kết"
            );
        }

        /*
         * =====================================================
         * 8. BANK ACCOUNT XID
         * =====================================================
         */
        if (
                bankAccount.getBankAccountXid()
                        == null
                        || bankAccount
                        .getBankAccountXid()
                        .isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Tài khoản ngân hàng chưa có Bank Hub XID"
            );
        }

        /*
         * =====================================================
         * 9. BALANCE
         * =====================================================
         */
        BigDecimal currentBalance =
                wallet.getBalance() == null
                        ? BigDecimal.ZERO
                        : wallet.getBalance();

        if (
                currentBalance.compareTo(
                        amount
                ) < 0
        ) {
            throw new IllegalArgumentException(
                    "Số dư OceanPay không đủ"
            );
        }

        /*
         * =====================================================
         * 10. RESERVE BALANCE
         * =====================================================
         */
        BigDecimal newBalance =
                currentBalance.subtract(
                        amount
                );

        wallet.setBalance(
                newBalance
        );

        walletRepository.save(
                wallet
        );

        /*
         * =====================================================
         * 11. REFERENCE CODE
         * =====================================================
         */
        String referenceCode =
                generateReferenceCode();

        /*
         * =====================================================
         * 12. CREATE TRANSACTION
         * =====================================================
         */
        OceanWalletTransaction transaction =
                OceanWalletTransaction
                        .builder()

                        .walletId(
                                wallet.getWalletId()
                        )

                        .transactionType(
                                WalletTransactionType.WITHDRAW
                        )

                        .source(
                                WalletTransactionSource.SEPAY_BANK
                        )

                        .status(
                                WalletTransactionStatus.PENDING
                        )

                        .amount(
                                amount
                        )

                        .balanceBefore(
                                currentBalance
                        )

                        .balanceAfter(
                                newBalance
                        )

                        .referenceCode(
                                referenceCode
                        )

                        .externalTransactionId(
                                null
                        )

                        /*
                         * Snapshot ngân hàng nhận tiền.
                         */
                        .bankAccountId(
                                bankAccount.getBankAccountId()
                        )

                        .bankAccountXid(
                                bankAccount.getBankAccountXid()
                        )

                        .bankCode(
                                bankAccount.getBankCode()
                        )

                        .bankName(
                                bankAccount.getBankName()
                        )

                        .accountNumber(
                                bankAccount.getAccountNumber()
                        )

                        .accountHolderName(
                                bankAccount.getAccountHolderName()
                        )

                        .description(
                                "Rút tiền OceanPay"
                        )

                        .createdAt(
                                LocalDateTime.now()
                        )

                        .build();

        return transactionRepository.save(
                transaction
        );
    }

    /*
     * =========================================================
     * COMPLETE WITHDRAW
     * =========================================================
     */
    @Transactional
    public OceanWalletTransaction completeWithdraw(
            String referenceCode,
            String externalTransactionId,
            String receivedBankAccountXid,
            BigDecimal receivedAmount
    ) {

        String normalizedCode =
                normalizeReferenceCode(
                        referenceCode
                );

        if (
                externalTransactionId == null
                        || externalTransactionId
                        .isBlank()
        ) {
            throw new IllegalArgumentException(
                    "SePay transaction ID không hợp lệ"
            );
        }

        if (
                receivedBankAccountXid == null
                        || receivedBankAccountXid
                        .isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Bank account XID không hợp lệ"
            );
        }

        OceanWalletTransaction transaction =
                transactionRepository
                        .findByReferenceCodeForUpdate(
                                normalizedCode
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy giao dịch rút tiền"
                                        )
                        );

        /*
         * =====================================================
         * PHẢI LÀ WITHDRAW
         * =====================================================
         */
        if (
                transaction.getTransactionType()
                        != WalletTransactionType.WITHDRAW
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không phải giao dịch rút tiền"
            );
        }

        /*
         * =====================================================
         * IDEMPOTENT
         * =====================================================
         */
        if (
                transaction.getStatus()
                        == WalletTransactionStatus.SUCCESS
        ) {
            return transaction;
        }

        if (
                transaction.getStatus()
                        != WalletTransactionStatus.PENDING
        ) {
            return transaction;
        }

        /*
         * =====================================================
         * VERIFY BANK ACCOUNT XID
         * =====================================================
         */
        if (
                transaction.getBankAccountXid()
                        == null
                        || !transaction
                        .getBankAccountXid()
                        .trim()
                        .equals(
                                receivedBankAccountXid.trim()
                        )
        ) {
            throw new IllegalArgumentException(
                    "Tài khoản ngân hàng nhận tiền không khớp giao dịch rút tiền"
            );
        }

        /*
         * =====================================================
         * VERIFY AMOUNT
         * =====================================================
         */
        if (
                receivedAmount == null
                        || transaction
                        .getAmount()
                        .compareTo(
                                receivedAmount
                        ) != 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền SePay không khớp giao dịch rút tiền"
            );
        }

        /*
         * =====================================================
         * VERIFY EXTERNAL TRANSACTION
         * =====================================================
         */
        if (
                transactionRepository
                        .existsByExternalTransactionId(
                                externalTransactionId
                        )
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch SePay đã được xử lý trước đó"
            );
        }

        /*
         * =====================================================
         * PENDING -> SUCCESS
         * =====================================================
         *
         * Không trừ balance lần 2.
         * Balance đã được reserve khi tạo PENDING.
         */
        transaction.setExternalTransactionId(
                externalTransactionId
        );

        transaction.setStatus(
                WalletTransactionStatus.SUCCESS
        );

        transaction.setCompletedAt(
                LocalDateTime.now()
        );

        transaction.setDescription(
                "Rút tiền OceanPay thành công"
        );

        OceanWalletTransaction saved = transactionRepository.save(transaction);

        walletRepository.findById(saved.getWalletId()).ifPresent(w ->
                paymentNotificationOutboxService.enqueueWithdrawResult(
                        w.getAuthId(), saved.getTransactionId(),
                        saved.getAmount(), true));

        return saved;
    }

    /*
     * =========================================================
     * FAILED + RESTORE BALANCE
     * =========================================================
     */
    @Transactional
    public OceanWalletTransaction
    failWithdrawAndRestoreBalance(
            String referenceCode,
            String reason
    ) {

        String normalizedCode =
                normalizeReferenceCode(
                        referenceCode
                );

        OceanWalletTransaction transaction =
                transactionRepository
                        .findByReferenceCodeForUpdate(
                                normalizedCode
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy giao dịch rút tiền"
                                        )
                        );

        /*
         * Chỉ PENDING mới được restore.
         */
        if (
                transaction.getStatus()
                        != WalletTransactionStatus.PENDING
        ) {
            return transaction;
        }

        OceanWallet wallet =
                walletRepository
                        .findByWalletIdForUpdate(
                                transaction.getWalletId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy ví OceanPay"
                                        )
                        );

        BigDecimal currentBalance =
                wallet.getBalance() == null
                        ? BigDecimal.ZERO
                        : wallet.getBalance();

        BigDecimal restoredBalance =
                currentBalance.add(
                        transaction.getAmount()
                );

        wallet.setBalance(
                restoredBalance
        );

        walletRepository.save(
                wallet
        );

        transaction.setStatus(
                WalletTransactionStatus.FAILED
        );

        transaction.setBalanceAfter(
                restoredBalance
        );

        transaction.setCompletedAt(
                LocalDateTime.now()
        );

        if (
                reason == null
                        || reason.isBlank()
        ) {
            transaction.setDescription(
                    "Rút tiền OceanPay thất bại"
            );
        } else {
            transaction.setDescription(
                    "Rút tiền OceanPay thất bại: "
                            + reason
            );
        }

        OceanWalletTransaction saved = transactionRepository.save(transaction);

        paymentNotificationOutboxService.enqueueWithdrawResult(
                wallet.getAuthId(), saved.getTransactionId(),
                saved.getAmount(), false);

        return saved;
    }

    /*
     * =========================================================
     * GET STATUS
     * =========================================================
     */
    @Transactional(readOnly = true)
    public OceanWalletWithdrawResponseDTO getWithdrawStatus(
            Long authId,
            Long transactionId
    ) {

        if (
                transactionId == null
                        || transactionId <= 0
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không hợp lệ"
            );
        }

        OceanWallet wallet =
                oceanWalletService.getWalletEntity(
                        authId
                );

        OceanWalletTransaction transaction =
                transactionRepository
                        .findById(
                                transactionId
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy giao dịch"
                                        )
                        );

        validateOwner(
                wallet,
                transaction
        );

        return toResponse(
                transaction
        );
    }

    /*
     * =========================================================
     * GET PENDING
     * =========================================================
     */
    @Transactional(readOnly = true)
    public OceanWalletWithdrawResponseDTO getPendingWithdraw(
            Long authId
    ) {

        OceanWallet wallet =
                oceanWalletService.getWalletEntity(
                        authId
                );

        return transactionRepository
                .findFirstByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
                        wallet.getWalletId(),
                        WalletTransactionType.WITHDRAW,
                        WalletTransactionStatus.PENDING
                )
                .map(
                        this::toResponse
                )
                .orElse(null);
    }

    /*
     * =========================================================
     * ENTITY -> DTO
     * =========================================================
     */
    public OceanWalletWithdrawResponseDTO toResponse(
            OceanWalletTransaction transaction
    ) {

        return OceanWalletWithdrawResponseDTO
                .builder()

                .transactionId(
                        transaction.getTransactionId()
                )

                .amount(
                        transaction.getAmount()
                )

                .status(
                        transaction.getStatus()
                )

                .referenceCode(
                        transaction.getReferenceCode()
                )

                .bankAccountId(
                        transaction.getBankAccountId()
                )

                .bankCode(
                        transaction.getBankCode()
                )

                .bankName(
                        transaction.getBankName()
                )

                .accountNumber(
                        transaction.getAccountNumber()
                )

                .accountHolderName(
                        transaction.getAccountHolderName()
                )

                .balanceBefore(
                        transaction.getBalanceBefore()
                )

                .balanceAfter(
                        transaction.getBalanceAfter()
                )

                .createdAt(
                        transaction.getCreatedAt()
                )

                .completedAt(
                        transaction.getCompletedAt()
                )

                .build();
    }

    /*
     * =========================================================
     * VALIDATE OWNER
     * =========================================================
     */
    private void validateOwner(
            OceanWallet wallet,
            OceanWalletTransaction transaction
    ) {

        if (
                transaction.getWalletId() == null
                        || !transaction
                        .getWalletId()
                        .equals(
                                wallet.getWalletId()
                        )
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không thuộc ví OceanPay hiện tại"
            );
        }

        if (
                transaction.getTransactionType()
                        != WalletTransactionType.WITHDRAW
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không phải giao dịch rút tiền"
            );
        }
    }

    /*
     * =========================================================
     * VALIDATE AMOUNT
     * =========================================================
     */
    private void validateAmount(
            BigDecimal amount
    ) {

        if (
                amount == null
                        || amount.compareTo(
                        BigDecimal.ZERO
                ) <= 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền rút phải lớn hơn 0"
            );
        }

        if (
                amount.compareTo(
                        MIN_WITHDRAW
                ) < 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền rút tối thiểu là 10.000 VNĐ"
            );
        }

        if (
                amount.compareTo(
                        MAX_WITHDRAW
                ) > 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền rút tối đa là 50.000.000 VNĐ"
            );
        }

        if (
                amount
                        .stripTrailingZeros()
                        .scale() > 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền rút phải là số nguyên VNĐ"
            );
        }
    }

    /*
     * =========================================================
     * NORMALIZE REFERENCE
     * =========================================================
     */
    private String normalizeReferenceCode(
            String referenceCode
    ) {

        if (
                referenceCode == null
                        || referenceCode.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Reference code không hợp lệ"
            );
        }

        return referenceCode
                .trim()
                .toUpperCase(
                        Locale.ROOT
                );
    }

    /*
     * =========================================================
     * GENERATE OWD
     * =========================================================
     */
    private String generateReferenceCode() {

        String referenceCode;

        do {
            referenceCode =
                    "OWD"
                            + UUID
                            .randomUUID()
                            .toString()
                            .replace(
                                    "-",
                                    ""
                            )
                            .substring(
                                    0,
                                    10
                            )
                            .toUpperCase(
                                    Locale.ROOT
                            );

        } while (
                transactionRepository
                        .existsByReferenceCode(
                                referenceCode
                        )
        );

        return referenceCode;
    }
}