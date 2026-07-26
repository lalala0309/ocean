package com.auth_service.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RefundAccountResponse {

    /**
     * Người dùng đã thiết lập tài khoản nhận hoàn tiền hay chưa.
     */
    private boolean hasRefundAccount;

    /**
     * Mã ngân hàng.
     */
    private String bankCode;

    /**
     * Số tài khoản.
     */
    private String accountNumber;

    /**
     * Tên chủ tài khoản.
     */
    private String accountName;
}