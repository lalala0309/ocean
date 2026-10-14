package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.payment_service.client.SePaySandboxTransactionClient;
import com.payment_service.dto.OceanWalletWithdrawRequestDTO;
import com.payment_service.dto.OceanWalletWithdrawResponseDTO;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.service.OceanWalletWithdrawService;
import com.payment_service.service.OceanWalletWithdrawTransactionService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(
        "/api/wallet/withdraw"
)
@RequiredArgsConstructor
public class OceanWalletWithdrawController {

    private final OceanWalletWithdrawService
            withdrawService;

    /*
     * =========================================================
     * WITHDRAW TRANSACTION SERVICE
     * =========================================================
     *
     * Hiện tại dependency này được dùng cho endpoint test
     * fail transaction PENDING.
     *
     * Sau khi hoàn tất test withdraw:
     *
     * - xóa endpoint /test/fail
     * - nếu controller không còn sử dụng service này
     *   thì xóa luôn dependency.
     * =========================================================
     */
    private final OceanWalletWithdrawTransactionService
            withdrawTransactionService;

    /*
     * =========================================================
     * SEPAY SANDBOX TRANSACTION CLIENT
     * =========================================================
     *
     * Chỉ dùng tạm trong quá trình debug Sandbox.
     *
     * Mục đích:
     *
     * kiểm tra transaction rút tiền đã thực sự
     * được tạo bên SePay Bank Hub hay chưa.
     *
     * Sau khi hoàn tất withdraw:
     *
     * - xóa endpoint /test/sepay-transactions
     * - xóa dependency này khỏi controller.
     * =========================================================
     */
    private final SePaySandboxTransactionClient
            sePaySandboxTransactionClient;

    /*
     * =========================================================
     * CREATE WITHDRAW
     * =========================================================
     *
     * POST
     *
     * /api/wallet/withdraw
     * =========================================================
     */
    @PostMapping
    public ResponseEntity<
            OceanWalletWithdrawResponseDTO
    > createWithdraw(

            Authentication authentication,

            @Valid
            @RequestBody
            OceanWalletWithdrawRequestDTO requestDTO
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletWithdrawResponseDTO responseDTO =
                withdrawService
                        .createWithdraw(
                                currentUser.authId(),
                                requestDTO
                        );

        return ResponseEntity.ok(
                responseDTO
        );
    }

    /*
     * =========================================================
     * GET PENDING WITHDRAW
     * =========================================================
     *
     * GET
     *
     * /api/wallet/withdraw/pending
     * =========================================================
     */
    @GetMapping(
            "/pending"
    )
    public ResponseEntity<
            OceanWalletWithdrawResponseDTO
    > getPendingWithdraw(
            Authentication authentication
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletWithdrawResponseDTO responseDTO =
                withdrawService
                        .getPendingWithdraw(
                                currentUser.authId()
                        );

        /*
         * Không có giao dịch rút đang PENDING.
         */
        if (
                responseDTO == null
        ) {

            return ResponseEntity
                    .noContent()
                    .build();
        }

        return ResponseEntity.ok(
                responseDTO
        );
    }

    /*
     * =========================================================
     * GET WITHDRAW STATUS
     * =========================================================
     *
     * GET
     *
     * /api/wallet/withdraw/{transactionId}
     * =========================================================
     */
    @GetMapping(
            "/{transactionId}"
    )
    public ResponseEntity<
            OceanWalletWithdrawResponseDTO
    > getWithdrawStatus(

            Authentication authentication,

            @PathVariable
            Long transactionId
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletWithdrawResponseDTO responseDTO =
                withdrawService
                        .getWithdrawStatus(
                                currentUser.authId(),
                                transactionId
                        );

        return ResponseEntity.ok(
                responseDTO
        );
    }

    /*
     * =========================================================
     * TEST ONLY - GET SEPAY SANDBOX TRANSACTIONS
     * =========================================================
     *
     * GET
     *
     * /api/wallet/withdraw/test/sepay-transactions
     *
     * Query params:
     *
     * bankAccountXid
     * transactionType
     * content
     *
     * Ví dụ:
     *
     * /api/wallet/withdraw/test/sepay-transactions
     * ?bankAccountXid=...
     * &transactionType=credit
     * &content=OWD...
     *
     * =========================================================
     *
     * Mục đích:
     *
     * xác định transaction withdraw đã được tạo thật
     * bên Bank Hub Sandbox hay chưa.
     *
     * Nếu tìm thấy OWD:
     *
     * Ocean
     *      ->
     * SePay transaction/create
     *
     * đã chạy thành công.
     *
     * Nếu không tìm thấy:
     *
     * lỗi nằm ở payout/client.
     *
     * Sau khi test xong phải xóa endpoint này.
     * =========================================================
     */
    @GetMapping(
            "/test/sepay-transactions"
    )
    public ResponseEntity<String>
    getSePayTransactions(

            Authentication authentication,

            @RequestParam(
                    required = false
            )
            String bankAccountXid,

            @RequestParam(
                    required = false
            )
            String transactionType,

            @RequestParam(
                    required = false
            )
            String content
    ) {

        /*
         * Endpoint debug vẫn yêu cầu user đăng nhập.
         */
        getCurrentUser(
                authentication
        );

        String response =
                sePaySandboxTransactionClient
                        .getTransactions(
                                bankAccountXid,
                                transactionType,
                                content
                        );

        return ResponseEntity.ok(
                response
        );
    }

    /*
     * =========================================================
     * TEST ONLY - FAIL PENDING WITHDRAW
     * =========================================================
     *
     * POST
     *
     * /api/wallet/withdraw/test/fail/{referenceCode}
     *
     * =========================================================
     *
     * Chỉ dùng trong quá trình test.
     *
     * Transaction PENDING sẽ:
     *
     * PENDING
     *      ->
     * FAILED
     *
     * đồng thời số tiền đã reserve sẽ được hoàn
     * lại vào wallet.
     *
     * Sau khi hoàn tất chức năng withdraw:
     *
     * XÓA endpoint này.
     * =========================================================
     */
    @PostMapping(
            "/test/fail/{referenceCode}"
    )
    public ResponseEntity<
            OceanWalletWithdrawResponseDTO
    > failTestWithdraw(

            Authentication authentication,

            @PathVariable
            String referenceCode
    ) {

        /*
         * Endpoint vẫn yêu cầu đăng nhập.
         */
        getCurrentUser(
                authentication
        );

        OceanWalletTransaction transaction =
                withdrawTransactionService
                        .failWithdrawAndRestoreBalance(
                                referenceCode,
                                "Hủy giao dịch test cũ"
                        );

        OceanWalletWithdrawResponseDTO responseDTO =
                withdrawTransactionService
                        .toResponse(
                                transaction
                        );

        return ResponseEntity.ok(
                responseDTO
        );
    }

    /*
     * =========================================================
     * CURRENT USER
     * =========================================================
     *
     * Lấy JwtUser từ Spring Security Authentication.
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