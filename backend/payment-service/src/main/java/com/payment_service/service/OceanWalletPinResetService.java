package com.payment_service.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletPinResetConfirmRequestDTO;
import com.payment_service.dto.OceanWalletPinResetResponseDTO;
import com.payment_service.dto.OceanWalletPinResetSendOtpResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletPinResetOtp;
import com.payment_service.repository.OceanWalletPinResetOtpRepository;
import com.payment_service.repository.OceanWalletRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletPinResetService {

    /*
     * =========================================================
     * CONFIG OTP
     * =========================================================
     */
    private static final int OTP_EXPIRE_MINUTES = 5;

    private static final int MAX_ATTEMPTS = 5;

    private static final SecureRandom RANDOM =
            new SecureRandom();

    private final OceanWalletService
            oceanWalletService;

    private final OceanWalletRepository
            walletRepository;

    private final OceanWalletPinResetOtpRepository
            otpRepository;

    private final PasswordEncoder
            passwordEncoder;

    /*
     * =========================================================
     * GỬI OTP
     * =========================================================
     */
    @Transactional
    public OceanWalletPinResetSendOtpResponseDTO sendOtp(
            Long authId,
            String email
    ) {

        /*
         * =====================================================
         * 1. KIỂM TRA VÍ
         * =====================================================
         */
        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        if (
                wallet.getActivatedAt()
                        == null
        ) {
            throw new IllegalArgumentException(
                    "OceanPay chưa được kích hoạt"
            );
        }

        /*
         * =====================================================
         * 2. KIỂM TRA EMAIL
         * =====================================================
         */
        if (
                email == null
                        || email.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Không xác định được email người dùng"
            );
        }

        /*
         * =====================================================
         * 3. HỦY OTP CŨ
         * =====================================================
         *
         * Khi gửi OTP mới thì OTP cũ
         * không còn hiệu lực.
         */
        otpRepository
                .findFirstByAuthIdAndUsedFalseOrderByCreatedAtDesc(
                        authId
                )
                .ifPresent(
                        oldOtp -> {

                            oldOtp.setUsed(
                                    true
                            );

                            otpRepository.save(
                                    oldOtp
                            );
                        }
                );

        /*
         * =====================================================
         * 4. TẠO OTP MỚI
         * =====================================================
         */
        String otpCode =
                generateOtp();

        LocalDateTime expiresAt =
                LocalDateTime
                        .now()
                        .plusMinutes(
                                OTP_EXPIRE_MINUTES
                        );

        OceanWalletPinResetOtp otp =
                OceanWalletPinResetOtp
                        .builder()

                        .authId(
                                authId
                        )

                        .email(
                                email
                        )

                        .otpCode(
                                otpCode
                        )

                        .expiresAt(
                                expiresAt
                        )

                        .attemptCount(
                                0
                        )

                        .used(
                                false
                        )

                        .createdAt(
                                LocalDateTime.now()
                        )

                        .build();

        otpRepository.save(
                otp
        );

        /*
         * =====================================================
         * 5. GỬI EMAIL
         * =====================================================
         *
         * Hiện tại email của bạn đang là email test.
         *
         * Khi bạn đã có service gửi mail thật,
         * gọi hàm gửi mail tại đây.
         *
         * Ví dụ:
         *
         * emailService.sendPinResetOtp(email, otpCode);
         */

        /*
         * =====================================================
         * 6. TEST MODE - IN OTP RA CONSOLE
         * =====================================================
         */
        System.out.println();
        System.out.println(
                "========================================"
        );
        System.out.println(
                "[OCEANPAY PIN RESET OTP]"
        );
        System.out.println(
                "Auth ID: " + authId
        );
        System.out.println(
                "Email: " + email
        );
        System.out.println(
                "OTP: " + otpCode
        );
        System.out.println(
                "Expires in: "
                        + OTP_EXPIRE_MINUTES
                        + " minutes"
        );
        System.out.println(
                "========================================"
        );
        System.out.println();

        /*
         * =====================================================
         * 7. RESPONSE
         * =====================================================
         */
        return OceanWalletPinResetSendOtpResponseDTO
                .builder()

                .email(
                        maskEmail(
                                email
                        )
                )

                .expiresInSeconds(
                        OTP_EXPIRE_MINUTES
                                * 60
                )

                .message(
                        "Mã OTP đặt lại PIN đã được gửi"
                )

                .build();
    }

    /*
     * =========================================================
     * XÁC NHẬN OTP + ĐẶT PIN MỚI
     * =========================================================
     */
    @Transactional
    public OceanWalletPinResetResponseDTO confirmReset(
            Long authId,
            OceanWalletPinResetConfirmRequestDTO request
    ) {

        /*
         * =====================================================
         * 1. VALIDATE REQUEST
         * =====================================================
         */
        if (
                request == null
        ) {
            throw new IllegalArgumentException(
                    "Dữ liệu đặt lại PIN không hợp lệ"
            );
        }

        /*
         * =====================================================
         * 2. PIN MỚI = CONFIRM PIN
         * =====================================================
         */
        if (
                !request
                        .getNewPin()
                        .equals(
                                request
                                        .getConfirmPin()
                        )
        ) {
            throw new IllegalArgumentException(
                    "PIN xác nhận không khớp PIN mới"
            );
        }

        /*
         * =====================================================
         * 3. LẤY OTP MỚI NHẤT
         * =====================================================
         */
        OceanWalletPinResetOtp otp =
                otpRepository
                        .findFirstByAuthIdAndUsedFalseOrderByCreatedAtDesc(
                                authId
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không có yêu cầu đặt lại PIN đang hoạt động"
                                        )
                        );

        /*
         * =====================================================
         * 4. KIỂM TRA OTP ĐÃ DÙNG
         * =====================================================
         */
        if (
                Boolean.TRUE.equals(
                        otp.getUsed()
                )
        ) {
            throw new IllegalArgumentException(
                    "OTP đã được sử dụng"
            );
        }

        /*
         * =====================================================
         * 5. KIỂM TRA HẾT HẠN
         * =====================================================
         */
        if (
                otp.getExpiresAt()
                        == null
                        || LocalDateTime
                        .now()
                        .isAfter(
                                otp.getExpiresAt()
                        )
        ) {

            otp.setUsed(
                    true
            );

            otpRepository.save(
                    otp
            );

            throw new IllegalArgumentException(
                    "OTP đã hết hạn"
            );
        }

        /*
         * =====================================================
         * 6. KIỂM TRA SỐ LẦN NHẬP
         * =====================================================
         */
        int attempts =
                otp.getAttemptCount()
                        == null
                        ? 0
                        : otp.getAttemptCount();

        if (
                attempts >= MAX_ATTEMPTS
        ) {

            otp.setUsed(
                    true
            );

            otpRepository.save(
                    otp
            );

            throw new IllegalArgumentException(
                    "OTP đã vượt quá số lần thử cho phép"
            );
        }

        /*
         * =====================================================
         * 7. KIỂM TRA OTP
         * =====================================================
         */
        if (
                !otp
                        .getOtpCode()
                        .equals(
                                request.getOtp()
                        )
        ) {

            int newAttemptCount =
                    attempts + 1;

            otp.setAttemptCount(
                    newAttemptCount
            );

            /*
             * Nếu sai đủ 5 lần,
             * OTP bị khóa luôn.
             */
            if (
                    newAttemptCount
                            >= MAX_ATTEMPTS
            ) {
                otp.setUsed(
                        true
                );
            }

            otpRepository.save(
                    otp
            );

            if (
                    newAttemptCount
                            >= MAX_ATTEMPTS
            ) {
                throw new IllegalArgumentException(
                        "OTP không chính xác và đã vượt quá số lần thử cho phép"
                );
            }

            throw new IllegalArgumentException(
                    "OTP không chính xác"
            );
        }

        /*
         * =====================================================
         * 8. LẤY WALLET
         * =====================================================
         */
        OceanWallet currentWallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        /*
         * =====================================================
         * 9. LOCK WALLET
         * =====================================================
         */
        OceanWallet wallet =
                walletRepository
                        .findByWalletIdForUpdate(
                                currentWallet
                                        .getWalletId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy ví OceanPay"
                                        )
                        );

        /*
         * =====================================================
         * 10. KHÔNG CHO PIN MỚI TRÙNG PIN CŨ
         * =====================================================
         */
        if (
                wallet.getPinHash()
                        != null
                        && !wallet
                        .getPinHash()
                        .isBlank()
                        && passwordEncoder.matches(
                                request.getNewPin(),
                                wallet.getPinHash()
                        )
        ) {
            throw new IllegalArgumentException(
                    "PIN mới không được trùng PIN hiện tại"
            );
        }

        /*
         * =====================================================
         * 11. HASH PIN MỚI
         * =====================================================
         */
        String newPinHash =
                passwordEncoder.encode(
                        request.getNewPin()
                );

        wallet.setPinHash(
                newPinHash
        );

        walletRepository.save(
                wallet
        );

        /*
         * =====================================================
         * 12. ĐÁNH DẤU OTP ĐÃ DÙNG
         * =====================================================
         */
        otp.setUsed(
                true
        );

        otpRepository.save(
                otp
        );

        /*
         * =====================================================
         * 13. RESPONSE
         * =====================================================
         */
        return OceanWalletPinResetResponseDTO
                .builder()

                .success(
                        true
                )

                .message(
                        "Đặt lại PIN OceanPay thành công"
                )

                .build();
    }

    /*
     * =========================================================
     * TẠO OTP 6 SỐ
     * =========================================================
     */
    private String generateOtp() {

        int value =
                100000
                        + RANDOM.nextInt(
                                900000
                        );

        return String.valueOf(
                value
        );
    }

    /*
     * =========================================================
     * ẨN EMAIL
     * =========================================================
     *
     * a@gmail.com
     *
     * ->
     *
     * a***@gmail.com
     */
    private String maskEmail(
            String email
    ) {

        if (
                email == null
                        || email.isBlank()
                        || !email.contains("@")
        ) {
            return email;
        }

        int atIndex =
                email.indexOf(
                        "@"
                );

        String localPart =
                email.substring(
                        0,
                        atIndex
                );

        String domain =
                email.substring(
                        atIndex
                );

        if (
                localPart.length()
                        <= 1
        ) {
            return localPart
                    + "***"
                    + domain;
        }

        return localPart.substring(
                0,
                1
        )
                + "***"
                + domain;
    }
}