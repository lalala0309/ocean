package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.payment_service.enums.OceanWalletTopUpMethod;
import com.payment_service.enums.WalletTransactionSource;
import com.payment_service.enums.WalletTransactionStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OceanWalletTopUpResponseDTO {

    private Long transactionId;

    private BigDecimal amount;

    private WalletTransactionStatus status;

    private WalletTransactionSource source;

    private OceanWalletTopUpMethod method;

    /*
     * Mã dùng để đối soát giao dịch.
     */
    private String referenceCode;

    /*
     * Nội dung chuyển khoản.
     */
    private String transferContent;

    /*
     * =====================================================
     * NGÂN HÀNG CỦA USER
     * =====================================================
     *
     * Dùng cho LINKED_BANK.
     */
    private Long bankAccountId;

    private String bankCode;

    private String bankName;

    private String accountNumber;

    private String accountHolderName;

    /*
     * =====================================================
     * TÀI KHOẢN NHẬN CỦA OCEANPAY
     * =====================================================
     */

    private String receiverBankCode;

    private String receiverBankName;

    private String receiverAccountNumber;

    private String receiverAccountName;

    /*
     * =====================================================
     * QR
     * =====================================================
     */

    private String qrCodeUrl;

    private LocalDateTime createdAt;
    
     /*
     * Thời điểm phiên nạp tiền hết hạn.
     */
    private LocalDateTime expiresAt;
}