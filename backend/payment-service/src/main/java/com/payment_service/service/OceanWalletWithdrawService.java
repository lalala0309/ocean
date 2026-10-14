package com.payment_service.service;

import org.springframework.stereotype.Service;

import com.payment_service.dto.OceanWalletWithdrawRequestDTO;
import com.payment_service.dto.OceanWalletWithdrawResponseDTO;
import com.payment_service.dto.PayoutRequestDTO;
import com.payment_service.dto.PayoutResultDTO;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.payout.PayoutGateway;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletWithdrawService {

    private final OceanWalletWithdrawTransactionService
            withdrawTransactionService;

    private final PayoutGateway
            payoutGateway;

    /*
     * =========================================================
     * CREATE WITHDRAW
     * =========================================================
     */
    public OceanWalletWithdrawResponseDTO createWithdraw(
            Long authId,
            OceanWalletWithdrawRequestDTO requestDTO
    ) {

        /*
         * 1. Tạo PENDING + reserve balance.
         */
        OceanWalletTransaction transaction =
                withdrawTransactionService
                        .createPendingWithdraw(
                                authId,
                                requestDTO
                        );

        /*
         * 2. Build payout request.
         */
        PayoutRequestDTO payoutRequestDTO =
                PayoutRequestDTO
                        .builder()

                        .referenceCode(
                                transaction
                                        .getReferenceCode()
                        )

                        .amount(
                                transaction
                                        .getAmount()
                        )

                        .bankAccountXid(
                                transaction
                                        .getBankAccountXid()
                        )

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

                        .build();

        /*
         * 3. Call payout gateway.
         */
        PayoutResultDTO payoutResultDTO;

        try {

            payoutResultDTO =
                    payoutGateway.submit(
                            payoutRequestDTO
                    );

        } catch (
                IllegalArgumentException exception
        ) {

            /*
             * Provider reject rõ ràng.
             */
            withdrawTransactionService
                    .failWithdrawAndRestoreBalance(
                            transaction
                                    .getReferenceCode(),
                            exception.getMessage()
                    );

            throw exception;

        } catch (
                IllegalStateException exception
        ) {

            String message =
                    exception.getMessage();

            /*
             * Timeout / provider 5xx.
             *
             * Chưa chắc SePay đã nhận transaction.
             * Giữ PENDING để chờ IPN/reconcile.
             */
            if (
                    message != null
                            && message.startsWith(
                            "SEPAY_PAYOUT_UNKNOWN:"
                    )
            ) {
                throw exception;
            }

            /*
             * Local/config error chắc chắn.
             */
            withdrawTransactionService
                    .failWithdrawAndRestoreBalance(
                            transaction
                                    .getReferenceCode(),
                            message
                    );

            throw exception;
        }

        /*
         * 4. Provider reject.
         */
        if (
                payoutResultDTO == null
                        || !payoutResultDTO
                        .isAccepted()
        ) {

            String reason;

            if (
                    payoutResultDTO == null
            ) {
                reason =
                        "SePay Sandbox không phản hồi";

            } else if (
                    payoutResultDTO.getMessage() == null
                            || payoutResultDTO
                            .getMessage()
                            .isBlank()
            ) {
                reason =
                        "SePay Sandbox từ chối giao dịch";

            } else {
                reason =
                        payoutResultDTO.getMessage();
            }

            withdrawTransactionService
                    .failWithdrawAndRestoreBalance(
                            transaction
                                    .getReferenceCode(),
                            reason
                    );

            throw new IllegalStateException(
                    reason
            );
        }

        /*
         * 5. ACCEPTED.
         *
         * Không SUCCESS ở đây.
         * Chờ Bank Hub IPN.
         */
        return withdrawTransactionService
                .toResponse(
                        transaction
                );
    }

    /*
     * =========================================================
     * GET STATUS
     * =========================================================
     */
    public OceanWalletWithdrawResponseDTO getWithdrawStatus(
            Long authId,
            Long transactionId
    ) {

        return withdrawTransactionService
                .getWithdrawStatus(
                        authId,
                        transactionId
                );
    }

    /*
     * =========================================================
     * GET PENDING
     * =========================================================
     */
    public OceanWalletWithdrawResponseDTO getPendingWithdraw(
            Long authId
    ) {

        return withdrawTransactionService
                .getPendingWithdraw(
                        authId
                );
    }
}