package com.payment_service.payout;

import java.math.BigDecimal;

import org.springframework.stereotype.Component;

import com.payment_service.client.SePaySandboxTransactionClient;
import com.payment_service.dto.PayoutRequestDTO;
import com.payment_service.dto.PayoutResultDTO;
import com.payment_service.dto.SePayMockTransactionDataDTO;
import com.payment_service.dto.SePayMockTransactionRequestDTO;
import com.payment_service.dto.SePayMockTransactionResponseDTO;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class SePaySandboxPayoutGateway
        implements PayoutGateway {

    private final SePaySandboxTransactionClient
            transactionClient;

    @Override
    public PayoutResultDTO submit(
            PayoutRequestDTO requestDTO
    ) {

        validateRequest(
                requestDTO
        );

        /*
         * =====================================================
         * MÔ PHỎNG TIỀN VÀO BANK KHÁCH
         * =====================================================
         */
        SePayMockTransactionRequestDTO sePayRequestDTO =
                SePayMockTransactionRequestDTO
                        .builder()

                        .bankAccountXid(
                                requestDTO
                                        .getBankAccountXid()
                        )

                        .transferType(
                                "credit"
                        )

                        .amount(
                                requestDTO
                                        .getAmount()
                        )

                        .transactionContent(
                                "OCEAN "
                                        + requestDTO
                                        .getReferenceCode()
                        )

                        .build();

        SePayMockTransactionResponseDTO responseDTO =
                transactionClient
                        .createCreditTransaction(
                                sePayRequestDTO
                        );

        if (
                responseDTO.getCode() == null
                        || responseDTO.getCode() != 201
        ) {

            return PayoutResultDTO
                    .builder()
                    .accepted(false)
                    .message(
                            responseDTO.getMessage()
                    )
                    .build();
        }

        SePayMockTransactionDataDTO dataDTO =
                responseDTO.getData();

        if (
                dataDTO == null
                        || dataDTO.getTransactionId() == null
                        || dataDTO
                        .getTransactionId()
                        .isBlank()
        ) {

            return PayoutResultDTO
                    .builder()
                    .accepted(false)
                    .message(
                            "SePay tạo giao dịch nhưng không trả transaction_id"
                    )
                    .build();
        }

        return PayoutResultDTO
                .builder()
                .accepted(true)
                .providerTransactionId(
                        dataDTO.getTransactionId()
                )
                .message(
                        "SePay Sandbox đã tạo giao dịch credit vào tài khoản ngân hàng khách"
                )
                .build();
    }

    private void validateRequest(
            PayoutRequestDTO requestDTO
    ) {

        if (requestDTO == null) {

            throw new IllegalArgumentException(
                    "Payout request không hợp lệ"
            );
        }

        if (
                requestDTO.getReferenceCode() == null
                        || requestDTO
                        .getReferenceCode()
                        .isBlank()
        ) {

            throw new IllegalArgumentException(
                    "Reference code không hợp lệ"
            );
        }

        if (
                requestDTO.getBankAccountXid() == null
                        || requestDTO
                        .getBankAccountXid()
                        .isBlank()
        ) {

            throw new IllegalArgumentException(
                    "Tài khoản ngân hàng chưa có Bank Hub XID"
            );
        }

        BigDecimal amount =
                requestDTO.getAmount();

        if (
                amount == null
                        || amount.compareTo(
                                BigDecimal.ZERO
                        ) <= 0
        ) {

            throw new IllegalArgumentException(
                    "Số tiền payout không hợp lệ"
            );
        }
    }
}