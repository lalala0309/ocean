package com.payment_service.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletTransactionDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.repository.OceanWalletTransactionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletTransactionService {

    private final OceanWalletService
            oceanWalletService;

    private final OceanWalletTransactionRepository
            transactionRepository;

    /*
     * =========================================================
     * DANH SÁCH GIAO DỊCH
     * =========================================================
     *
     * GET
     * /api/wallet/transactions?page=0&size=20
     */
    @Transactional(readOnly = true)
    public Page<OceanWalletTransactionDTO> getMyTransactions(
            Long authId,
            int page,
            int size
    ) {

        /*
         * =====================================================
         * 1. LẤY VÍ HIỆN TẠI
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        /*
         * =====================================================
         * 2. CHUẨN HÓA PAGE
         * =====================================================
         */
        int safePage =
                Math.max(
                        page,
                        0
                );

        /*
         * =====================================================
         * 3. CHUẨN HÓA SIZE
         * =====================================================
         *
         * Tối thiểu:
         * 1
         *
         * Tối đa:
         * 100
         */
        int safeSize =
                Math.min(
                        Math.max(
                                size,
                                1
                        ),
                        100
                );

        Pageable pageable =
                PageRequest.of(
                        safePage,
                        safeSize
                );

        /*
         * =====================================================
         * 4. LẤY DANH SÁCH GIAO DỊCH
         * =====================================================
         */
        return transactionRepository
                .findByWalletIdOrderByCreatedAtDesc(
                        wallet.getWalletId(),
                        pageable
                )
                .map(
                        this::toDTO
                );
    }

    /*
     * =========================================================
     * CHI TIẾT GIAO DỊCH
     * =========================================================
     *
     * GET
     * /api/wallet/transactions/{transactionId}
     */
    @Transactional(readOnly = true)
    public OceanWalletTransactionDTO getMyTransactionDetail(
            Long authId,
            Long transactionId
    ) {

        /*
         * =====================================================
         * 1. VALIDATE TRANSACTION ID
         * =====================================================
         */
        if (
                transactionId == null
                        || transactionId <= 0
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 2. LẤY VÍ HIỆN TẠI
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        /*
         * =====================================================
         * 3. TÌM GIAO DỊCH
         * =====================================================
         */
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
         * =====================================================
         * 4. KIỂM TRA OWNER
         * =====================================================
         *
         * Không cho user đọc giao dịch
         * của ví OceanPay khác.
         */
        if (
                transaction.getWalletId()
                        == null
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

        /*
         * =====================================================
         * 5. RESPONSE
         * =====================================================
         */
        return toDTO(
                transaction
        );
    }

    /*
     * =========================================================
     * ENTITY -> DTO
     * =========================================================
     *
     * DTO dùng chung cho:
     *
     * TOP_UP
     * WITHDRAW
     * PAYMENT
     * REFUND
     * RECEIVE
     * ADJUSTMENT
     *
     * Các field ngân hàng có thể null
     * nếu giao dịch không phải WITHDRAW.
     */
    private OceanWalletTransactionDTO toDTO(
            OceanWalletTransaction transaction
    ) {

        return OceanWalletTransactionDTO
                .builder()

                /*
                 * =================================================
                 * THÔNG TIN CƠ BẢN
                 * =================================================
                 */
                .transactionId(
                        transaction
                                .getTransactionId()
                )

                .transactionType(
                        transaction
                                .getTransactionType()
                )

                .source(
                        transaction
                                .getSource()
                )

                .amount(
                        transaction
                                .getAmount()
                )

                .status(
                        transaction
                                .getStatus()
                )

                /*
                 * =================================================
                 * BALANCE
                 * =================================================
                 *
                 * TOP_UP:
                 * balanceBefore -> balanceAfter tăng
                 *
                 * WITHDRAW:
                 * balanceBefore -> balanceAfter giảm
                 */
                .balanceBefore(
                        transaction
                                .getBalanceBefore()
                )

                .balanceAfter(
                        transaction
                                .getBalanceAfter()
                )

                /*
                 * =================================================
                 * REFERENCE
                 * =================================================
                 */
                .referenceCode(
                        transaction
                                .getReferenceCode()
                )

                .externalTransactionId(
                        transaction
                                .getExternalTransactionId()
                )

                /*
                 * =================================================
                 * THÔNG TIN NGÂN HÀNG
                 * =================================================
                 *
                 * Chủ yếu dùng cho WITHDRAW.
                 *
                 * TOP_UP / PAYMENT / REFUND
                 * có thể null.
                 */
                .bankCode(
                        transaction
                                .getBankCode()
                )

                .bankName(
                        transaction
                                .getBankName()
                )

                .accountNumber(
                        transaction
                                .getAccountNumber()
                )

                .accountHolderName(
                        transaction
                                .getAccountHolderName()
                )

                /*
                 * =================================================
                 * DESCRIPTION
                 * =================================================
                 */
                .description(
                        transaction
                                .getDescription()
                )

                /*
                 * =================================================
                 * TIME
                 * =================================================
                 */
                .createdAt(
                        transaction
                                .getCreatedAt()
                )

                .completedAt(
                        transaction
                                .getCompletedAt()
                )

                .build();
    }
}