package com.payment_service.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.client.SePayBankHubClient;
import com.payment_service.config.SePayBankHubProperties;
import com.payment_service.dto.OceanWalletBankLinkResponseDTO;
import com.payment_service.dto.OceanWalletBankLinkStatusResponseDTO;
import com.payment_service.dto.OceanWalletBankUnlinkResponseDTO;
import com.payment_service.dto.SePayLinkTokenRequestDTO;
import com.payment_service.dto.SePayLinkTokenResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletBankAccount;
import com.payment_service.entity.OceanWalletBankLinkSession;
import com.payment_service.enums.WalletBankLinkStatus;
import com.payment_service.enums.WalletStatus;
import com.payment_service.repository.OceanWalletBankAccountRepository;
import com.payment_service.repository.OceanWalletBankLinkSessionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletBankLinkService {

    private final OceanWalletService
            oceanWalletService;

    private final SePayBankHubService
            sePayBankHubService;

    private final SePayBankHubClient
            sePayBankHubClient;

    private final SePayBankHubProperties
            properties;

    private final OceanWalletBankLinkSessionRepository
            linkSessionRepository;

    private final OceanWalletBankAccountRepository
            bankAccountRepository;

    /*
     * =========================================================
     * TẠO PHIÊN LIÊN KẾT TÀI KHOẢN NGÂN HÀNG
     * =========================================================
     */
    @Transactional
    public OceanWalletBankLinkResponseDTO createLink(
            Long authId
    ) {

        /*
         * =====================================================
         * 1. LẤY VÍ OCEANPAY
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        /*
         * =====================================================
         * 2. CHỈ VÍ ACTIVE MỚI ĐƯỢC LIÊN KẾT
         * =====================================================
         */
        validateWalletActive(
                wallet
        );

        /*
         * =====================================================
         * 3. KIỂM TRA COMPANY XID
         * =====================================================
         */
        String companyXid =
                getCompanyXid();

        /*
         * =====================================================
         * 4. LẤY ACCESS TOKEN SEPAY
         * =====================================================
         */
        String accessToken =
                sePayBankHubService
                        .getAccessToken();

        /*
         * =====================================================
         * 5. TẠO LINK TOKEN CHO LIÊN KẾT
         * =====================================================
         */
        SePayLinkTokenRequestDTO request =
                SePayLinkTokenRequestDTO
                        .builder()
                        .companyXid(
                                companyXid
                        )
                        .purpose(
                                "LINK_BANK_ACCOUNT"
                        )
                        .isMobileApp(
                                0
                        )
                        .language(
                                "vi"
                        )
                        .build();

        /*
         * =====================================================
         * 6. GỌI SEPAY
         * =====================================================
         */
        SePayLinkTokenResponseDTO response =
                sePayBankHubClient
                        .createLinkToken(
                                accessToken,
                                request
                        );

        validateLinkTokenResponse(
                response
        );

        /*
         * =====================================================
         * 7. LƯU SESSION OCEAN
         * =====================================================
         */
        OceanWalletBankLinkSession session =
                OceanWalletBankLinkSession
                        .builder()
                        .walletId(
                                wallet.getWalletId()
                        )
                        .linkTokenXid(
                                response.getXid()
                        )
                        .status(
                                WalletBankLinkStatus.PENDING
                        )
                        .sePayExpiresAt(
                                response.getExpiresAt()
                        )
                        .build();

        linkSessionRepository.save(
                session
        );

        /*
         * =====================================================
         * 8. TRẢ HOSTED LINK CHO FRONTEND
         * =====================================================
         */
        return OceanWalletBankLinkResponseDTO
                .builder()
                .linkTokenXid(
                        response.getXid()
                )
                .hostedLinkUrl(
                        response.getHostedLinkUrl()
                )
                .expiresAt(
                        response.getExpiresAt()
                )
                .build();
    }

    /*
     * =========================================================
     * LẤY TRẠNG THÁI PHIÊN LIÊN KẾT NGÂN HÀNG
     * =========================================================
     *
     * Frontend dùng API:
     *
     * GET
     * /api/wallet/banks/link-status/{linkTokenXid}
     *
     * để polling kết quả của SePay.
     *
     * PENDING
     * -> vẫn đang chờ
     *
     * LINKED
     * -> liên kết thành công
     *
     * IDENTITY_MISMATCH
     * -> tên tài khoản ngân hàng không khớp OceanPay
     *
     * IDENTITY_UNAVAILABLE
     * -> không lấy được tên để xác minh
     *
     * FAILED
     * -> SePay báo thất bại
     *
     * EXPIRED
     * -> phiên hết hạn
     * =========================================================
     */
    @Transactional(readOnly = true)
    public OceanWalletBankLinkStatusResponseDTO
    getLinkStatus(
            Long authId,
            String linkTokenXid
    ) {

        /*
         * =====================================================
         * 1. KIỂM TRA LINK TOKEN XID
         * =====================================================
         */
        if (
                linkTokenXid == null
                        || linkTokenXid.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Link Token XID không hợp lệ"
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
         * 3. TÌM LINK SESSION
         * =====================================================
         */
        OceanWalletBankLinkSession session =
                linkSessionRepository
                        .findByLinkTokenXid(
                                linkTokenXid
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy phiên liên kết ngân hàng"
                                        )
                        );

        /*
         * =====================================================
         * 4. SESSION PHẢI THUỘC VÍ HIỆN TẠI
         * =====================================================
         */
        if (
                session.getWalletId() == null
                        || !session
                        .getWalletId()
                        .equals(
                                wallet.getWalletId()
                        )
        ) {
            throw new IllegalArgumentException(
                    "Phiên liên kết không thuộc ví OceanPay hiện tại"
            );
        }

        /*
         * =====================================================
         * 5. LẤY TRẠNG THÁI
         * =====================================================
         */
        WalletBankLinkStatus status =
                session.getStatus();

        /*
         * =====================================================
         * 6. TRẢ KẾT QUẢ CHO FRONTEND
         * =====================================================
         */
        return OceanWalletBankLinkStatusResponseDTO
                .builder()
                .linkTokenXid(
                        session.getLinkTokenXid()
                )
                .status(
                        status
                )
                .message(
                        resolveStatusMessage(
                                status
                        )
                )
                .build();
    }

    /*
     * =========================================================
     * TẠO PHIÊN HỦY LIÊN KẾT TÀI KHOẢN NGÂN HÀNG
     * =========================================================
     *
     * OceanPay KHÔNG tự đặt active = false tại đây.
     *
     * Method này chỉ:
     * - kiểm tra tài khoản
     * - tạo Link Token UNLINK_BANK_ACCOUNT
     * - trả Hosted Link cho frontend
     *
     * active = false chỉ được cập nhật sau khi SePay
     * gửi webhook xác nhận hủy liên kết thành công.
     */
    @Transactional
    public OceanWalletBankUnlinkResponseDTO createUnlink(
            Long authId,
            Long bankAccountId
    ) {

        /*
         * =====================================================
         * 1. KIỂM TRA BANK ACCOUNT ID
         * =====================================================
         */
        if (
                bankAccountId == null
                        || bankAccountId <= 0
        ) {
            throw new IllegalArgumentException(
                    "Tài khoản ngân hàng không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 2. LẤY VÍ OCEANPAY
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        /*
         * =====================================================
         * 3. CHỈ VÍ ACTIVE MỚI ĐƯỢC HỦY LIÊN KẾT
         * =====================================================
         */
        validateWalletActive(
                wallet
        );

        /*
         * =====================================================
         * 4. TÌM TÀI KHOẢN NGÂN HÀNG
         * =====================================================
         */
        OceanWalletBankAccount bankAccount =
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

        /*
         * =====================================================
         * 5. KIỂM TRA ACCOUNT THUỘC ĐÚNG WALLET
         * =====================================================
         */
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

        /*
         * =====================================================
         * 6. ACCOUNT PHẢI ĐANG ACTIVE
         * =====================================================
         */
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
         * 7. PHẢI CÓ BANK ACCOUNT XID CỦA SEPAY
         * =====================================================
         */
        String bankAccountXid =
                bankAccount
                        .getBankAccountXid();

        if (
                bankAccountXid == null
                        || bankAccountXid.isBlank()
        ) {
            throw new IllegalStateException(
                    "Tài khoản ngân hàng không có Bank Account XID"
            );
        }

        /*
         * =====================================================
         * 8. KIỂM TRA COMPANY XID
         * =====================================================
         */
        String companyXid =
                getCompanyXid();

        /*
         * =====================================================
         * 9. LẤY ACCESS TOKEN SEPAY
         * =====================================================
         */
        String accessToken =
                sePayBankHubService
                        .getAccessToken();

        /*
         * =====================================================
         * 10. REQUEST UNLINK BANK ACCOUNT
         * =====================================================
         *
         * SePay yêu cầu bank_account_xid khi:
         *
         * purpose = UNLINK_BANK_ACCOUNT
         */
        SePayLinkTokenRequestDTO request =
                SePayLinkTokenRequestDTO
                        .builder()
                        .companyXid(
                                companyXid
                        )
                        .purpose(
                                "UNLINK_BANK_ACCOUNT"
                        )
                        .bankAccountXid(
                                bankAccountXid
                        )
                        .isMobileApp(
                                0
                        )
                        .language(
                                "vi"
                        )
                        .build();

        /*
         * =====================================================
         * 11. GỌI SEPAY TẠO LINK TOKEN
         * =====================================================
         */
        SePayLinkTokenResponseDTO response =
                sePayBankHubClient
                        .createLinkToken(
                                accessToken,
                                request
                        );

        validateLinkTokenResponse(
                response
        );

        /*
         * =====================================================
         * 12. LƯU SESSION HỦY LIÊN KẾT
         * =====================================================
         *
         * Chưa đổi active=false ở đây.
         */
        OceanWalletBankLinkSession session =
                OceanWalletBankLinkSession
                        .builder()
                        .walletId(
                                wallet.getWalletId()
                        )
                        .linkTokenXid(
                                response.getXid()
                        )
                        .bankAccountXid(
                                bankAccountXid
                        )
                        .status(
                                WalletBankLinkStatus.PENDING
                        )
                        .sePayExpiresAt(
                                response.getExpiresAt()
                        )
                        .build();

        linkSessionRepository.save(
                session
        );

        /*
         * =====================================================
         * 13. TRẢ HOSTED LINK CHO FRONTEND
         * =====================================================
         */
        return OceanWalletBankUnlinkResponseDTO
                .builder()
                .bankAccountId(
                        bankAccount.getBankAccountId()
                )
                .linkTokenXid(
                        response.getXid()
                )
                .hostedLinkUrl(
                        response.getHostedLinkUrl()
                )
                .expiresAt(
                        response.getExpiresAt()
                )
                .build();
    }

    /*
     * =========================================================
     * MESSAGE THEO TRẠNG THÁI LINK
     * =========================================================
     */
    private String resolveStatusMessage(
            WalletBankLinkStatus status
    ) {

        if (
                status == null
        ) {
            return "Đang chờ kết quả liên kết ngân hàng.";
        }

        return switch (status) {

            case PENDING ->
                    "Đang chờ kết quả liên kết ngân hàng.";

            case LINKED ->
                    "Liên kết tài khoản ngân hàng thành công.";

            case IDENTITY_MISMATCH ->
                    "Tên chủ tài khoản ngân hàng không khớp với tên chủ ví OceanPay.";

            case IDENTITY_UNAVAILABLE ->
                    "Không thể xác minh tên chủ tài khoản ngân hàng.";

            case FAILED ->
                    "Liên kết tài khoản ngân hàng không thành công.";

            case EXPIRED ->
                    "Phiên liên kết ngân hàng đã hết hạn.";

            default ->
                    "Không xác định được trạng thái liên kết ngân hàng.";
        };
    }

    /*
     * =========================================================
     * KIỂM TRA WALLET ACTIVE
     * =========================================================
     */
    private void validateWalletActive(
            OceanWallet wallet
    ) {

        if (
                wallet.getStatus()
                        != WalletStatus.ACTIVE
        ) {
            throw new IllegalArgumentException(
                    "Bạn cần kích hoạt OceanPay trước khi sử dụng tài khoản ngân hàng"
            );
        }
    }

    /*
     * =========================================================
     * LẤY COMPANY XID
     * =========================================================
     */
    private String getCompanyXid() {

        String companyXid =
                properties
                        .getCompanyXid();

        if (
                companyXid == null
                        || companyXid.isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình SEPAY_BANKHUB_COMPANY_XID"
            );
        }

        return companyXid;
    }

    /*
     * =========================================================
     * KIỂM TRA RESPONSE SEPAY
     * =========================================================
     */
    private void validateLinkTokenResponse(
            SePayLinkTokenResponseDTO response
    ) {

        if (
                response == null
                        || response.getXid() == null
                        || response.getXid().isBlank()
        ) {
            throw new IllegalStateException(
                    "SePay không trả về Link Token XID"
            );
        }

        if (
                response.getHostedLinkUrl() == null
                        || response
                        .getHostedLinkUrl()
                        .isBlank()
        ) {
            throw new IllegalStateException(
                    "SePay không trả về Hosted Link"
            );
        }
    }
}