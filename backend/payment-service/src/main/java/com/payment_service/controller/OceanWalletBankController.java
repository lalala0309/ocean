package com.payment_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.OceanWalletBankAccountResponseDTO;
import com.payment_service.dto.OceanWalletBankLinkResponseDTO;
import com.payment_service.dto.OceanWalletBankLinkStatusResponseDTO;
import com.payment_service.dto.OceanWalletBankUnlinkResponseDTO;
import com.payment_service.service.OceanWalletBankAccountService;
import com.payment_service.service.OceanWalletBankLinkService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wallet/banks")
@RequiredArgsConstructor
public class OceanWalletBankController {

    private final OceanWalletBankLinkService
            bankLinkService;

    private final OceanWalletBankAccountService
            bankAccountService;

    /*
     * =========================================================
     * TẠO HOSTED LINK LIÊN KẾT NGÂN HÀNG
     * =========================================================
     *
     * POST
     * /api/wallet/banks/link
     *
     * Luồng:
     * OceanPay
     * -> tạo Link Token tại SePay
     * -> lưu OceanWalletBankLinkSession = PENDING
     * -> trả linkTokenXid + hostedLinkUrl
     * -> frontend mở SePay
     */
    @PostMapping("/link")
    public ResponseEntity<
            OceanWalletBankLinkResponseDTO
    > createBankLink(
            Authentication authentication
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletBankLinkResponseDTO response =
                bankLinkService
                        .createLink(
                                currentUser.authId()
                        );

        return ResponseEntity.ok(
                response
        );
    }

    /*
     * =========================================================
     * KIỂM TRA TRẠNG THÁI PHIÊN LIÊN KẾT NGÂN HÀNG
     * =========================================================
     *
     * GET
     * /api/wallet/banks/link-status/{linkTokenXid}
     *
     * Frontend sử dụng endpoint này để polling
     * trong lúc SePay đang mở.
     *
     * Các trạng thái có thể gặp:
     *
     * PENDING
     * -> vẫn đang chờ SePay xử lý
     *
     * LINKED
     * -> tên chủ tài khoản hợp lệ
     * -> tài khoản đã được OceanPay chấp nhận
     *
     * IDENTITY_MISMATCH
     * -> tên chủ tài khoản ngân hàng
     *    không khớp tên chủ ví OceanPay
     *
     * IDENTITY_UNAVAILABLE
     * -> không đủ thông tin để đối chiếu tên
     *
     * FAILED
     * -> phiên liên kết thất bại
     *
     * EXPIRED
     * -> phiên liên kết đã hết hạn
     */
    @GetMapping(
            "/link-status/{linkTokenXid}"
    )
    public ResponseEntity<
            OceanWalletBankLinkStatusResponseDTO
    > getBankLinkStatus(
            Authentication authentication,
            @PathVariable
            String linkTokenXid
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletBankLinkStatusResponseDTO response =
                bankLinkService
                        .getLinkStatus(
                                currentUser.authId(),
                                linkTokenXid
                        );

        return ResponseEntity.ok(
                response
        );
    }

    /*
     * =========================================================
     * TẠO HOSTED LINK HỦY LIÊN KẾT NGÂN HÀNG
     * =========================================================
     *
     * POST
     * /api/wallet/banks/{bankAccountId}/unlink
     *
     * Ví dụ:
     *
     * POST
     * /api/wallet/banks/1/unlink
     *
     * Endpoint này KHÔNG tự xóa tài khoản
     * và KHÔNG tự đặt active = false.
     *
     * Nó chỉ:
     * - kiểm tra tài khoản thuộc ví hiện tại
     * - gọi SePay với purpose = UNLINK_BANK_ACCOUNT
     * - truyền bank_account_xid
     * - trả hostedLinkUrl cho frontend
     *
     * Sau khi người dùng xác nhận trên SePay,
     * webhook mới cập nhật:
     *
     * active = false
     */
    @PostMapping(
            "/{bankAccountId}/unlink"
    )
    public ResponseEntity<
            OceanWalletBankUnlinkResponseDTO
    > createBankUnlink(
            Authentication authentication,
            @PathVariable
            Long bankAccountId
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletBankUnlinkResponseDTO response =
                bankLinkService
                        .createUnlink(
                                currentUser.authId(),
                                bankAccountId
                        );

        return ResponseEntity.ok(
                response
        );
    }

    /*
     * =========================================================
     * LẤY DANH SÁCH TÀI KHOẢN NGÂN HÀNG ĐÃ LIÊN KẾT
     * =========================================================
     *
     * GET
     * /api/wallet/banks
     *
     * Chỉ trả các tài khoản:
     *
     * active = true
     *
     * Các tài khoản bị từ chối do sai tên
     * sẽ không xuất hiện ở đây vì webhook
     * không lưu chúng vào bank account.
     */
    @GetMapping
    public ResponseEntity<
            List<
                    OceanWalletBankAccountResponseDTO
            >
    > getMyBankAccounts(
            Authentication authentication
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        List<
                OceanWalletBankAccountResponseDTO
        > accounts =
                bankAccountService
                        .getMyBankAccounts(
                                currentUser.authId()
                        );

        return ResponseEntity.ok(
                accounts
        );
    }

    /*
     * =========================================================
     * LẤY USER HIỆN TẠI TỪ JWT
     * =========================================================
     */
    private JwtUser getCurrentUser(
            Authentication authentication
    ) {

        if (
                authentication == null
                        || !authentication
                        .isAuthenticated()
                        || !(
                                authentication
                                        .getPrincipal()
                                        instanceof JwtUser jwtUser
                        )
        ) {
            throw new IllegalArgumentException(
                    "Không xác định được người dùng đăng nhập"
            );
        }

        return jwtUser;
    }
}