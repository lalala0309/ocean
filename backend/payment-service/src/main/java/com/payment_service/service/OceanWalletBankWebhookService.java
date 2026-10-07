package com.payment_service.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.client.SePayBankHubClient;
import com.payment_service.config.SePayBankHubProperties;
import com.payment_service.dto.SePayBankAccountDataDTO;
import com.payment_service.dto.SePayBankAccountDetailResponseDTO;
import com.payment_service.dto.SePayWebhookEventDTO;
import com.payment_service.dto.SePayWebhookMetadataDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletBankAccount;
import com.payment_service.entity.OceanWalletBankLinkSession;
import com.payment_service.enums.WalletBankLinkStatus;
import com.payment_service.repository.OceanWalletBankAccountRepository;
import com.payment_service.repository.OceanWalletBankLinkSessionRepository;
import com.payment_service.repository.OceanWalletRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletBankWebhookService {

    private static final Pattern DIACRITICS_PATTERN =
            Pattern.compile("\\p{M}+");

    private static final Pattern NON_ALPHANUMERIC_PATTERN =
            Pattern.compile("[^A-Z0-9 ]");

    private static final Pattern MULTIPLE_SPACE_PATTERN =
            Pattern.compile("\\s+");

    private final SePayBankHubProperties properties;

    private final SePayBankHubService sePayBankHubService;

    private final SePayBankHubClient sePayBankHubClient;

    private final OceanWalletBankLinkSessionRepository
            linkSessionRepository;

    private final OceanWalletBankAccountRepository
            bankAccountRepository;

    private final OceanWalletRepository
            oceanWalletRepository;

    /*
     * =========================================================
     * KIỂM TRA SECRET KEY WEBHOOK
     * =========================================================
     */
    public boolean isValidSecret(
            String receivedSecret
    ) {

        String expectedSecret =
                properties.getWebhookSecret();

        if (
                expectedSecret == null
                        || expectedSecret.isBlank()
                        || receivedSecret == null
                        || receivedSecret.isBlank()
        ) {
            return false;
        }

        return MessageDigest.isEqual(
                expectedSecret.getBytes(
                        StandardCharsets.UTF_8
                ),
                receivedSecret.getBytes(
                        StandardCharsets.UTF_8
                )
        );
    }

    /*
     * =========================================================
     * XỬ LÝ EVENT WEBHOOK
     * =========================================================
     */
    @Transactional
    public void handleEvent(
            SePayWebhookEventDTO event
    ) {

        if (
                event == null
                        || event.getEvent() == null
                        || event.getMetadata() == null
        ) {
            return;
        }

        String eventName =
                event.getEvent();

        SePayWebhookMetadataDTO metadata =
                event.getMetadata();

        switch (eventName) {

            case "BANK_ACCOUNT_LINKED":

                handleBankAccountLinked(
                        metadata
                );

                break;

            case "BANK_ACCOUNT_UNLINKED":
            case "BANK_ACCOUNT_INACTIVATED":

                handleBankAccountInactive(
                        metadata
                );

                break;

            case "LINK_SESSION_FAILED":

                updateSessionStatus(
                        metadata,
                        WalletBankLinkStatus.FAILED
                );

                break;

            case "LINK_TOKEN_EXPIRED":
            case "LINK_SESSION_EXPIRED":

                updateSessionStatus(
                        metadata,
                        WalletBankLinkStatus.EXPIRED
                );

                break;

            default:
                break;
        }
    }

    /*
     * =========================================================
     * XỬ LÝ KHI SEPAY BÁO LIÊN KẾT THÀNH CÔNG
     * =========================================================
     */
    private void handleBankAccountLinked(
            SePayWebhookMetadataDTO metadata
    ) {

        /*
         * =====================================================
         * 1. KIỂM TRA DỮ LIỆU WEBHOOK
         * =====================================================
         */
        if (
                metadata.getLinkTokenXid() == null
                        || metadata.getLinkTokenXid().isBlank()
                        || metadata.getBankAccountXid() == null
                        || metadata.getBankAccountXid().isBlank()
        ) {
            return;
        }

        /*
         * =====================================================
         * 2. TÌM LINK SESSION CỦA OCEAN
         * =====================================================
         */
        OceanWalletBankLinkSession session =
                linkSessionRepository
                        .findByLinkTokenXid(
                                metadata.getLinkTokenXid()
                        )
                        .orElse(null);

        if (session == null) {
            return;
        }

        /*
         * Lưu thông tin session SePay ngay khi nhận webhook.
         */
        session.setLinkSessionXid(
                metadata.getLinkSessionXid()
        );

        session.setBankAccountXid(
                metadata.getBankAccountXid()
        );

        /*
         * =====================================================
         * 3. TÌM VÍ OCEANPAY
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletRepository
                        .findById(
                                session.getWalletId()
                        )
                        .orElse(null);

        if (wallet == null) {

            session.setStatus(
                    WalletBankLinkStatus.FAILED
            );

            session.setCompletedAt(
                    LocalDateTime.now()
            );

            linkSessionRepository.save(
                    session
            );

            return;
        }

        /*
         * =====================================================
         * 4. LẤY ACCESS TOKEN SEPAY
         * =====================================================
         */
        String accessToken =
                sePayBankHubService.getAccessToken();

        /*
         * =====================================================
         * 5. LẤY CHI TIẾT TÀI KHOẢN NGÂN HÀNG
         * =====================================================
         */
        SePayBankAccountDetailResponseDTO detailResponse =
                sePayBankHubClient.getBankAccountDetail(
                        accessToken,
                        metadata.getBankAccountXid()
                );

        if (
                detailResponse == null
                        || detailResponse.getData() == null
        ) {

            throw new IllegalStateException(
                    "Không lấy được thông tin tài khoản ngân hàng từ SePay"
            );
        }

        SePayBankAccountDataDTO bankData =
                detailResponse.getData();

        /*
         * =====================================================
         * 6. KIỂM TRA TÊN CHỦ TÀI KHOẢN
         *
         * OceanPay không còn bắt buộc CCCD từ SePay.
         * Chỉ cần SePay phải trả account_holder_name để Ocean
         * có thể đối chiếu với tên chủ ví.
         * =====================================================
         */
        if (
                isBlank(
                        bankData.getAccountHolderName()
                )
                        || isBlank(
                                wallet.getFullName()
                        )
        ) {

            session.setBankAccountXid(
                    getBankAccountXid(
                            bankData,
                            metadata
                    )
            );

            session.setStatus(
                    WalletBankLinkStatus.IDENTITY_UNAVAILABLE
            );

            session.setCompletedAt(
                    LocalDateTime.now()
            );

            linkSessionRepository.save(
                    session
            );

            return;
        }

        /*
         * =====================================================
         * 7. CHUẨN HÓA VÀ SO SÁNH HỌ TÊN
         *
         * Ví dụ:
         *
         * Ocean:
         * "Đỗ Văn J"
         *
         * SePay:
         * "DO VAN J"
         *
         * Sau chuẩn hóa:
         *
         * "DO VAN J"
         * ==
         * "DO VAN J"
         * =====================================================
         */
        String walletFullName =
                normalizeFullName(
                        wallet.getFullName()
                );

        String bankAccountHolderName =
                normalizeFullName(
                        bankData.getAccountHolderName()
                );

        boolean fullNameMatched =
                walletFullName.equals(
                        bankAccountHolderName
                );

        /*
         * =====================================================
         * 8. TÊN KHÔNG KHỚP
         *
         * SePay đã liên kết tài khoản ngân hàng thành công,
         * nhưng OceanPay không chấp nhận tài khoản này vì
         * chủ tài khoản không trùng với chủ ví.
         *
         * KHÔNG lưu vào ocean_wallet_bank_account.
         * =====================================================
         */
        if (!fullNameMatched) {

            session.setBankAccountXid(
                    getBankAccountXid(
                            bankData,
                            metadata
                    )
            );

            session.setStatus(
                    WalletBankLinkStatus.IDENTITY_MISMATCH
            );

            session.setCompletedAt(
                    LocalDateTime.now()
            );

            linkSessionRepository.save(
                    session
            );

            return;
        }

        /*
         * =====================================================
         * 9. TÊN KHỚP
         *
         * Tạo mới hoặc cập nhật tài khoản ngân hàng.
         * =====================================================
         */
        String bankAccountXid =
                getBankAccountXid(
                        bankData,
                        metadata
                );

        OceanWalletBankAccount account =
                bankAccountRepository
                        .findByBankAccountXid(
                                bankAccountXid
                        )
                        .orElseGet(
                                OceanWalletBankAccount::new
                        );

        account.setWalletId(
                wallet.getWalletId()
        );

        account.setBankAccountXid(
                bankAccountXid
        );

        account.setBankCode(
                bankData.getBankCode()
        );

        account.setBankName(
                bankData.getBrandName()
        );

        account.setAccountNumber(
                bankData.getAccountNumber()
        );

        account.setAccountHolderName(
                bankData.getAccountHolderName()
        );

        account.setActive(
                true
        );

        if (
                account.getLinkedAt() == null
        ) {

            account.setLinkedAt(
                    LocalDateTime.now()
            );
        }

        bankAccountRepository.save(
                account
        );

        /*
         * =====================================================
         * 10. HOÀN TẤT LINK SESSION
         * =====================================================
         */
        session.setBankAccountXid(
                bankAccountXid
        );

        session.setStatus(
                WalletBankLinkStatus.LINKED
        );

        session.setCompletedAt(
                LocalDateTime.now()
        );

        linkSessionRepository.save(
                session
        );
    }

    /*
     * =========================================================
     * TÀI KHOẢN BỊ HỦY / NGỪNG HOẠT ĐỘNG
     * =========================================================
     */
    private void handleBankAccountInactive(
            SePayWebhookMetadataDTO metadata
    ) {

        String bankAccountXid =
                metadata.getBankAccountXid();

        if (
                bankAccountXid == null
                        || bankAccountXid.isBlank()
        ) {
            return;
        }

        bankAccountRepository
                .findByBankAccountXid(
                        bankAccountXid
                )
                .ifPresent(
                        account -> {

                            account.setActive(
                                    false
                            );

                            bankAccountRepository.save(
                                    account
                            );
                        }
                );
    }

    /*
     * =========================================================
     * CẬP NHẬT LINK SESSION
     * =========================================================
     */
    private void updateSessionStatus(
            SePayWebhookMetadataDTO metadata,
            WalletBankLinkStatus status
    ) {

        String linkTokenXid =
                metadata.getLinkTokenXid();

        if (
                linkTokenXid == null
                        || linkTokenXid.isBlank()
        ) {
            return;
        }

        linkSessionRepository
                .findByLinkTokenXid(
                        linkTokenXid
                )
                .ifPresent(
                        session -> {

                            session.setStatus(
                                    status
                            );

                            String linkSessionXid =
                                    metadata.getLinkSessionXid();

                            if (
                                    linkSessionXid != null
                                            && !linkSessionXid.isBlank()
                            ) {

                                session.setLinkSessionXid(
                                        linkSessionXid
                                );
                            }

                            session.setCompletedAt(
                                    LocalDateTime.now()
                            );

                            linkSessionRepository.save(
                                    session
                            );
                        }
                );
    }

    /*
     * =========================================================
     * LẤY BANK ACCOUNT XID
     *
     * Ưu tiên giá trị lấy từ Bank Account Detail.
     * Nếu SePay không trả lại xid trong detail thì dùng xid
     * nhận trực tiếp từ webhook.
     * =========================================================
     */
    private String getBankAccountXid(
            SePayBankAccountDataDTO bankData,
            SePayWebhookMetadataDTO metadata
    ) {

        if (
                bankData != null
                        && !isBlank(
                                bankData.getXid()
                        )
        ) {

            return bankData.getXid();
        }

        return metadata.getBankAccountXid();
    }

    /*
     * =========================================================
     * CHUẨN HÓA HỌ TÊN
     *
     * Chỉ chuẩn hóa cách viết, KHÔNG fuzzy matching.
     *
     * "Lê Thị Như Ý"
     * "LE THI NHU Y"
     *
     * đều trở thành:
     *
     * "LE THI NHU Y"
     * =========================================================
     */
    private String normalizeFullName(
            String value
    ) {

        if (value == null) {
            return "";
        }

        String normalized =
                Normalizer.normalize(
                        value.trim(),
                        Normalizer.Form.NFD
                );

        normalized =
                DIACRITICS_PATTERN
                        .matcher(normalized)
                        .replaceAll("");

        /*
         * Chữ Đ/đ không bị loại bởi NFD
         * nên xử lý riêng.
         */
        normalized =
                normalized
                        .replace(
                                'Đ',
                                'D'
                        )
                        .replace(
                                'đ',
                                'd'
                        );

        normalized =
                normalized.toUpperCase(
                        Locale.ROOT
                );

        normalized =
                NON_ALPHANUMERIC_PATTERN
                        .matcher(normalized)
                        .replaceAll(" ");

        normalized =
                MULTIPLE_SPACE_PATTERN
                        .matcher(normalized)
                        .replaceAll(" ");

        return normalized.trim();
    }

    private boolean isBlank(
            String value
    ) {

        return value == null
                || value.isBlank();
    }
}