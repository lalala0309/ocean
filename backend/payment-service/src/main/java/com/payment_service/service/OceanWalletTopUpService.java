package com.payment_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletTopUpRequestDTO;
import com.payment_service.dto.OceanWalletTopUpResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletBankAccount;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.OceanWalletTopUpMethod;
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
public class OceanWalletTopUpService {

    /*
     * =========================================================
     * GIỚI HẠN NẠP TIỀN
     * =========================================================
     */
    private static final BigDecimal MIN_TOP_UP =
            new BigDecimal("10000");

    private static final BigDecimal MAX_TOP_UP =
            new BigDecimal("50000000");

    private final OceanWalletService oceanWalletService;
    private final OceanWalletRepository oceanWalletRepository;
    private final OceanWalletTransactionRepository transactionRepository;
    private final OceanWalletBankAccountRepository bankAccountRepository;
    private final OceanWalletQrService oceanWalletQrService;
    private final PaymentNotificationOutboxService paymentNotificationOutboxService;

    /*
     * =========================================================
     * THỜI GIAN HẾT HẠN PHIÊN NẠP
     * =========================================================
     *
     * Mặc định: 15 phút.
     */
    @Value(
            "${payment.oceanpay-topup.pending-expire-minutes:15}"
    )
    private long pendingExpireMinutes;

    /*
     * =========================================================
     * TẠO YÊU CẦU NẠP TIỀN
     * =========================================================
     */
    @Transactional
    public OceanWalletTopUpResponseDTO createTopUp(
            Long authId,
            OceanWalletTopUpRequestDTO request
    ) {

        /*
         * =====================================================
         * 1. VALIDATE REQUEST
         * =====================================================
         */
        if (request == null) {
            throw new IllegalArgumentException(
                    "Thông tin nạp tiền không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 2. LẤY VÍ
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletService.getWalletEntity(
                        authId
                );

        /*
         * =====================================================
         * 3. VÍ PHẢI ACTIVE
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
         * 4. KIỂM TRA SỐ TIỀN
         * =====================================================
         */
        BigDecimal amount =
                request.getAmount();

        validateAmount(
                amount
        );

        /*
         * =====================================================
         * 5. PHƯƠNG THỨC NẠP
         * =====================================================
         */
        OceanWalletTopUpMethod method =
                request.getMethod();

        if (method == null) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn phương thức nạp tiền"
            );
        }

        /*
         * =====================================================
         * 6. NGUỒN GIAO DỊCH + TÀI KHOẢN NGÂN HÀNG
         * =====================================================
         */
        OceanWalletBankAccount bankAccount =
                null;

        WalletTransactionSource source;

        if (
                method ==
                        OceanWalletTopUpMethod.QR
        ) {

            source =
                    WalletTransactionSource.QR_TRANSFER;

        } else if (
                method ==
                        OceanWalletTopUpMethod.LINKED_BANK
        ) {

            source =
                    WalletTransactionSource.SEPAY_BANK;

            Long bankAccountId =
                    request.getBankAccountId();

            if (
                    bankAccountId == null
                            || bankAccountId <= 0
            ) {
                throw new IllegalArgumentException(
                        "Vui lòng chọn tài khoản ngân hàng đã liên kết"
                );
            }

            bankAccount =
                    bankAccountRepository
                            .findById(
                                    bankAccountId
                            )
                            .orElseThrow(
                                    () ->
                                            new IllegalArgumentException(
                                                    "Không tìm thấy tài khoản ngân hàng"
                                            )
                            );

            if (
                    bankAccount.getWalletId() == null
                            || !bankAccount
                            .getWalletId()
                            .equals(
                                    wallet.getWalletId()
                            )
            ) {
                throw new IllegalArgumentException(
                        "Tài khoản ngân hàng không thuộc ví OceanPay hiện tại"
                );
            }

            if (
                    !Boolean.TRUE.equals(
                            bankAccount.getActive()
                    )
            ) {
                throw new IllegalArgumentException(
                        "Tài khoản ngân hàng đã được hủy liên kết"
                );
            }

            if (
                    bankAccount.getBankAccountXid() == null
                            || bankAccount
                            .getBankAccountXid()
                            .isBlank()
            ) {
                throw new IllegalArgumentException(
                        "Tài khoản ngân hàng chưa được SePay xác nhận"
                );
            }

        } else {
            throw new IllegalArgumentException(
                    "Phương thức nạp tiền không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 7. EXPIRE PHIÊN PENDING CŨ
         * =====================================================
         *
         * Chỉ thực hiện sau khi request mới đã hợp lệ.
         *
         * Như vậy nếu người dùng nhập sai thông tin
         * thì phiên PENDING hiện tại không bị mất.
         */
        expireOldPendingTopUps(
                wallet.getWalletId()
        );

        /*
         * =====================================================
         * 8. TẠO REFERENCE CODE
         * =====================================================
         */
        String referenceCode =
                generateReferenceCode();

        /*
         * =====================================================
         * 9. TẠO TRANSACTION PENDING
         * =====================================================
         *
         * CHƯA cộng balance ở đây.
         */
        OceanWalletTransaction transaction =
                OceanWalletTransaction
                        .builder()
                        .walletId(
                                wallet.getWalletId()
                        )
                        .transactionType(
                                WalletTransactionType.TOP_UP
                        )
                        .source(
                                source
                        )
                        .amount(
                                amount
                        )
                        .status(
                                WalletTransactionStatus.PENDING
                        )
                        .referenceCode(
                                referenceCode
                        )
                        .externalTransactionId(
                                null
                        )
                        .createdAt(
                                LocalDateTime.now()
                        )
                        .build();

        OceanWalletTransaction savedTransaction =
                transactionRepository.save(
                        transaction
                );

        /*
         * =====================================================
         * 10. RESPONSE
         * =====================================================
         */
        return toResponse(
                savedTransaction,
                method,
                bankAccount
        );
    }

    /*
     * =========================================================
     * LẤY PHIÊN NẠP TIỀN ĐANG CHỜ
     * =========================================================
     *
     * Dùng cho:
     *
     * GET /api/wallet/top-up/pending
     *
     * Nếu không có PENDING:
     *
     * return null
     *
     * Controller trả:
     *
     * 204 No Content
     */
    @Transactional
    public OceanWalletTopUpResponseDTO getPendingTopUp(
            Long authId
    ) {

        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        Optional<OceanWalletTransaction> optionalTransaction =
                transactionRepository
                        .findFirstByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
                                wallet.getWalletId(),
                                WalletTransactionType.TOP_UP,
                                WalletTransactionStatus.PENDING
                        );

        if (
                optionalTransaction.isEmpty()
        ) {
            return null;
        }

        OceanWalletTransaction transaction =
                optionalTransaction.get();

        /*
         * Scheduler chạy theo chu kỳ.
         *
         * Có thể giao dịch đã hết hạn nhưng scheduler
         * chưa đến lần chạy tiếp theo.
         *
         * Vì vậy kiểm tra trực tiếp ở đây.
         */
        if (
                isTransactionExpired(
                        transaction
                )
        ) {

            transaction.setStatus(
                    WalletTransactionStatus.EXPIRED
            );

            transactionRepository.save(
                    transaction
            );

            return null;
        }

        return toResponse(
                transaction,
                resolveMethod(
                        transaction.getSource()
                ),
                null
        );
    }

    /*
     * =========================================================
     * KIỂM TRA TRẠNG THÁI NẠP TIỀN
     * =========================================================
     *
     * GET
     * /api/wallet/top-up/{transactionId}
     */
    @Transactional
    public OceanWalletTopUpResponseDTO getTopUpStatus(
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
                oceanWalletService
                        .getWalletEntity(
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

        /*
         * Transaction phải thuộc wallet hiện tại.
         */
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
                        != WalletTransactionType.TOP_UP
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không phải giao dịch nạp tiền"
            );
        }

        /*
         * Nếu vẫn đang PENDING nhưng đã quá hạn,
         * đổi ngay thành EXPIRED.
         *
         * Không cần chờ scheduler.
         */
        if (
                transaction.getStatus()
                        == WalletTransactionStatus.PENDING
                        &&
                isTransactionExpired(
                        transaction
                )
        ) {

            transaction.setStatus(
                    WalletTransactionStatus.EXPIRED
            );

            transactionRepository.save(
                    transaction
            );
        }

        return toResponse(
                transaction,
                resolveMethod(
                        transaction.getSource()
                ),
                null
        );
    }

    /*
     * =========================================================
     * HOÀN TẤT GIAO DỊCH NẠP TIỀN
     * =========================================================
     *
     * Chỉ webhook SePay gọi method này.
     *
     * Frontend KHÔNG được gọi trực tiếp.
     */
    @Transactional
    public void completeTopUp(
            String referenceCode,
            String externalTransactionId,
            BigDecimal receivedAmount
    ) {

        /*
         * =====================================================
         * 1. VALIDATE REFERENCE CODE
         * =====================================================
         */
        if (
                referenceCode == null
                        || referenceCode.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Reference code không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 2. VALIDATE EXTERNAL TRANSACTION ID
         * =====================================================
         */
        if (
                externalTransactionId == null
                        || externalTransactionId.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "External transaction ID không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 3. VALIDATE SỐ TIỀN
         * =====================================================
         */
        if (
                receivedAmount == null
                        || receivedAmount.compareTo(
                                BigDecimal.ZERO
                        ) <= 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền nhận từ SePay không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 4. CHỐNG WEBHOOK TRÙNG
         * =====================================================
         *
         * Cùng SePay transaction ID đã xử lý
         * thì bỏ qua.
         */
        if (
                transactionRepository
                        .existsByExternalTransactionId(
                                externalTransactionId
                        )
        ) {
            return;
        }

        /*
         * =====================================================
         * 5. TÌM TRANSACTION OCEANPAY
         * =====================================================
         */
        OceanWalletTransaction transaction =
                transactionRepository
                        .findByReferenceCode(
                                referenceCode
                                        .trim()
                                        .toUpperCase(
                                                Locale.ROOT
                                        )
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy giao dịch nạp tiền"
                                        )
                        );

        /*
         * =====================================================
         * 6. PHẢI LÀ TOP_UP
         * =====================================================
         */
        if (
                transaction.getTransactionType()
                        != WalletTransactionType.TOP_UP
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không phải giao dịch nạp tiền"
            );
        }

        /*
         * =====================================================
         * 7. SUCCESS THÌ KHÔNG CỘNG LẠI
         * =====================================================
         */
        if (
                transaction.getStatus()
                        == WalletTransactionStatus.SUCCESS
        ) {
            return;
        }

        /*
         * =====================================================
         * 8. FAILED KHÔNG ĐƯỢC COMPLETE
         * =====================================================
         */
        if (
                transaction.getStatus()
                        == WalletTransactionStatus.FAILED
        ) {
            return;
        }

        /*
         * =====================================================
         * 9. CHỈ PENDING HOẶC EXPIRED ĐƯỢC COMPLETE
         * =====================================================
         *
         * EXPIRED vẫn được SUCCESS nếu:
         *
         * - webhook hợp lệ
         * - đúng reference
         * - đúng số tiền
         * - tiền thật đã vào ngân hàng
         *
         * Điều này tránh trường hợp:
         *
         * QR vừa hết hạn
         * nhưng tiền ngân hàng vừa được chuyển thành công.
         */
        if (
                transaction.getStatus()
                        != WalletTransactionStatus.PENDING
                        &&
                transaction.getStatus()
                        != WalletTransactionStatus.EXPIRED
        ) {
            return;
        }

        /*
         * =====================================================
         * 10. KIỂM TRA SỐ TIỀN THỰC NHẬN
         * =====================================================
         */
        if (
                transaction
                        .getAmount()
                        .compareTo(
                                receivedAmount
                        ) != 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền nhận được không khớp với giao dịch nạp tiền"
            );
        }

        /*
         * =====================================================
         * 11. LOCK WALLET
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletRepository
                        .findByWalletIdForUpdate(
                                transaction.getWalletId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy ví OceanPay"
                                        )
                        );

        /*
         * =====================================================
         * 12. WALLET PHẢI ACTIVE
         * =====================================================
         */
        if (
                wallet.getStatus()
                        != WalletStatus.ACTIVE
        ) {
            throw new IllegalStateException(
                    "OceanPay không ở trạng thái hoạt động"
            );
        }

        /*
         * =====================================================
         * 13. BALANCE HIỆN TẠI
         * =====================================================
         */
        BigDecimal currentBalance =
                wallet.getBalance() == null
                        ? BigDecimal.ZERO
                        : wallet.getBalance();

        /*
         * =====================================================
         * 14. CỘNG TIỀN
         * =====================================================
         */
        wallet.setBalance(
                currentBalance.add(
                        receivedAmount
                )
        );

        /*
         * =====================================================
         * 15. TRANSACTION SUCCESS
         * =====================================================
         */
        transaction.setStatus(
                WalletTransactionStatus.SUCCESS
        );

        transaction.setExternalTransactionId(
                externalTransactionId.trim()
        );

        /*
         * =====================================================
         * 16. SAVE
         * =====================================================
         */
        oceanWalletRepository.save(
                wallet
        );

        transactionRepository.save(
                transaction
        );

        paymentNotificationOutboxService.enqueueWalletTopUp(
                wallet.getAuthId(),
                transaction.getTransactionId(),
                receivedAmount);
    }

    /*
     * =========================================================
     * ĐÁNH DẤU TOP UP FAILED
     * =========================================================
     *
     * Chỉ PENDING mới được chuyển sang FAILED.
     *
     * SUCCESS / EXPIRED / FAILED giữ nguyên.
     */
    @Transactional
    public void failTopUp(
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

        OceanWalletTransaction transaction =
                transactionRepository
                        .findByReferenceCode(
                                referenceCode
                                        .trim()
                                        .toUpperCase(
                                                Locale.ROOT
                                        )
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy giao dịch nạp tiền"
                                        )
                        );

        if (
                transaction.getTransactionType()
                        != WalletTransactionType.TOP_UP
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không phải giao dịch nạp tiền"
            );
        }

        /*
         * Chỉ PENDING mới được FAILED.
         */
        if (
                transaction.getStatus()
                        != WalletTransactionStatus.PENDING
        ) {
            return;
        }

        transaction.setStatus(
                WalletTransactionStatus.FAILED
        );

        transactionRepository.save(
                transaction
        );
    }

    /*
     * =========================================================
     * EXPIRE PENDING CŨ KHI TẠO PHIÊN MỚI
     * =========================================================
     *
     * Mỗi ví chỉ giữ một TOP_UP PENDING.
     */
    private void expireOldPendingTopUps(
            Long walletId
    ) {

        if (
                walletId == null
        ) {
            return;
        }

        List<OceanWalletTransaction> pendingTransactions =
                transactionRepository
                        .findByWalletIdAndTransactionTypeAndStatusOrderByCreatedAtDesc(
                                walletId,
                                WalletTransactionType.TOP_UP,
                                WalletTransactionStatus.PENDING
                        );

        if (
                pendingTransactions.isEmpty()
        ) {
            return;
        }

        for (
                OceanWalletTransaction transaction :
                pendingTransactions
        ) {

            if (
                    transaction.getStatus()
                            != WalletTransactionStatus.PENDING
            ) {
                continue;
            }

            transaction.setStatus(
                    WalletTransactionStatus.EXPIRED
            );
        }

        transactionRepository.saveAll(
                pendingTransactions
        );
    }

    /*
     * =========================================================
     * KIỂM TRA TRANSACTION ĐÃ HẾT HẠN CHƯA
     * =========================================================
     */
    private boolean isTransactionExpired(
            OceanWalletTransaction transaction
    ) {

        LocalDateTime expiresAt =
                calculateExpiresAt(
                        transaction
                );

        if (
                expiresAt == null
        ) {
            return false;
        }

        /*
         * Hết hạn khi:
         *
         * now >= expiresAt
         */
        return !LocalDateTime
                .now()
                .isBefore(
                        expiresAt
                );
    }

    /*
     * =========================================================
     * TÍNH THỜI ĐIỂM HẾT HẠN
     * =========================================================
     */
    private LocalDateTime calculateExpiresAt(
            OceanWalletTransaction transaction
    ) {

        if (
                transaction == null
                        || transaction.getCreatedAt() == null
        ) {
            return null;
        }

        return transaction
                .getCreatedAt()
                .plusMinutes(
                        pendingExpireMinutes
                );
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
        ) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập số tiền cần nạp"
            );
        }

        if (
                amount.compareTo(
                        BigDecimal.ZERO
                ) <= 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền nạp phải lớn hơn 0"
            );
        }

        if (
                amount.compareTo(
                        MIN_TOP_UP
                ) < 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền nạp tối thiểu là 10.000 VNĐ"
            );
        }

        if (
                amount.compareTo(
                        MAX_TOP_UP
                ) > 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền nạp tối đa là 50.000.000 VNĐ"
            );
        }

        /*
         * Chỉ dùng số nguyên VNĐ.
         */
        if (
                amount.stripTrailingZeros()
                        .scale() > 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền nạp phải là số nguyên VNĐ"
            );
        }
    }

    /*
     * =========================================================
     * TẠO REFERENCE CODE
     * =========================================================
     */
    private String generateReferenceCode() {

        String referenceCode;

        do {

            referenceCode =
                    "OTP"
                            +
                            UUID.randomUUID()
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

    /*
     * =========================================================
     * SOURCE -> TOP UP METHOD
     * =========================================================
     */
    private OceanWalletTopUpMethod resolveMethod(
            WalletTransactionSource source
    ) {

        if (
                source ==
                        WalletTransactionSource.SEPAY_BANK
        ) {
            return OceanWalletTopUpMethod.LINKED_BANK;
        }

        return OceanWalletTopUpMethod.QR;
    }

    /*
     * =========================================================
     * ENTITY -> DTO
     * =========================================================
     */
    private OceanWalletTopUpResponseDTO toResponse(
            OceanWalletTransaction transaction,
            OceanWalletTopUpMethod method,
            OceanWalletBankAccount bankAccount
    ) {

        String transferContent =
                "OCEAN "
                        +
                        transaction.getReferenceCode();

        boolean qrMethod =
                method ==
                        OceanWalletTopUpMethod.QR;

        /*
         * Thời điểm giao dịch hết hạn.
         */
        LocalDateTime expiresAt =
                calculateExpiresAt(
                        transaction
                );

        return OceanWalletTopUpResponseDTO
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

                .source(
                        transaction.getSource()
                )

                .method(
                        method
                )

                .referenceCode(
                        transaction.getReferenceCode()
                )

                .transferContent(
                        transferContent
                )

                /*
                 * =================================================
                 * BANK ACCOUNT ĐÃ LIÊN KẾT
                 * =================================================
                 */
                .bankAccountId(
                        bankAccount != null
                                ? bankAccount.getBankAccountId()
                                : null
                )

                .bankCode(
                        bankAccount != null
                                ? bankAccount.getBankCode()
                                : null
                )

                .bankName(
                        bankAccount != null
                                ? bankAccount.getBankName()
                                : null
                )

                .accountNumber(
                        bankAccount != null
                                ? bankAccount.getAccountNumber()
                                : null
                )

                .accountHolderName(
                        bankAccount != null
                                ? bankAccount.getAccountHolderName()
                                : null
                )

                /*
                 * =================================================
                 * RECEIVER CHO QR
                 * =================================================
                 */
                .receiverBankCode(
                        qrMethod
                                ? oceanWalletQrService.getBankCode()
                                : null
                )

                .receiverBankName(
                        qrMethod
                                ? oceanWalletQrService.getBankName()
                                : null
                )

                .receiverAccountNumber(
                        qrMethod
                                ? oceanWalletQrService.getAccountNumber()
                                : null
                )

                .receiverAccountName(
                        qrMethod
                                ? oceanWalletQrService.getAccountName()
                                : null
                )

                /*
                 * =================================================
                 * QR
                 * =================================================
                 */
                .qrCodeUrl(
                        qrMethod
                                ? oceanWalletQrService.buildQrCodeUrl(
                                        transaction.getAmount(),
                                        transferContent
                                )
                                : null
                )

                .createdAt(
                        transaction.getCreatedAt()
                )

                .expiresAt(
                        expiresAt
                )

                .build();
    }
}