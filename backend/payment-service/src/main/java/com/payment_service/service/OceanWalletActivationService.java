package com.payment_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.payment_service.dto.OceanWalletActivationRequestDTO;
import com.payment_service.dto.OceanWalletActivationResponseDTO;
import com.payment_service.dto.OceanWalletSendOtpResponseDTO;
import com.payment_service.dto.OceanWalletVerifyOtpResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletOtp;
import com.payment_service.enums.WalletStatus;
import com.payment_service.repository.OceanWalletRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletActivationService {

    private final OceanWalletRepository oceanWalletRepository;
    private final OceanWalletOtpService oceanWalletOtpService;
    private final OceanWalletFileService oceanWalletFileService;
    private final PasswordEncoder passwordEncoder;

    /*
     * =========================================================
     * GỬI OTP KÍCH HOẠT
     * =========================================================
     */
    @Transactional
    public OceanWalletSendOtpResponseDTO sendOtp(
            Long authId,
            String email
    ) {

        validateAuthId(authId);

        if (
                email == null
                        || email.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Không tìm thấy email người dùng"
            );
        }

        /*
         * User chưa có ví thì tạo ngay.
         */
        OceanWallet wallet =
                oceanWalletRepository
                        .findByAuthId(authId)
                        .orElseGet(
                                () ->
                                        createInitialWallet(
                                                authId
                                        )
                        );

        /*
         * Ví đã từng được kích hoạt.
         */
        if (
                wallet.getActivatedAt()
                        != null
        ) {
            throw new IllegalArgumentException(
                    "OceanPay đã được kích hoạt"
            );
        }

        /*
         * Sinh OTP.
         */
        OceanWalletOtp otp =
                oceanWalletOtpService
                        .createOtp(
                                authId,
                                email.trim()
                        );

        /*
         * =====================================================
         * TẠM THỜI CHỈ DÙNG ĐỂ TEST BACKEND.
         *
         * Sau khi nối Email Service thật sẽ xóa đoạn này.
         * =====================================================
         */
        System.out.println(
                "============================================"
        );
        System.out.println(
                "OCEANPAY OTP DEV ONLY: "
                        + otp.getOtpCode()
        );
        System.out.println(
                "============================================"
        );

        return OceanWalletSendOtpResponseDTO
                .builder()
                .maskedEmail(
                        maskEmail(
                                email.trim()
                        )
                )
                .expiresInSeconds(300)
                .message(
                        "Mã OTP đã được tạo và gửi đến email của bạn"
                )
                .build();
    }

    /*
     * =========================================================
     * XÁC MINH OTP
     * =========================================================
     */
    @Transactional
    public OceanWalletVerifyOtpResponseDTO verifyOtp(
            Long authId,
            String otp
    ) {

        validateAuthId(authId);

        oceanWalletOtpService.verifyOtp(
                authId,
                otp
        );

        return OceanWalletVerifyOtpResponseDTO
                .builder()
                .verified(true)
                .message(
                        "Xác minh OTP thành công"
                )
                .build();
    }

    /*
     * =========================================================
     * HOÀN TẤT KÍCH HOẠT OCEANPAY
     * =========================================================
     */
    @Transactional
    public OceanWalletActivationResponseDTO completeActivation(
            Long authId,
            OceanWalletActivationRequestDTO request,
            MultipartFile cccdFront,
            MultipartFile cccdBack
    ) {

        validateAuthId(authId);

        if (request == null) {
            throw new IllegalArgumentException(
                    "Thông tin kích hoạt không được để trống"
            );
        }

        OceanWallet wallet =
                oceanWalletRepository
                        .findByAuthId(authId)
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy ví OceanPay"
                                        )
                        );

        /*
         * Không kích hoạt lần thứ hai.
         */
        if (
                wallet.getActivatedAt()
                        != null
        ) {
            throw new IllegalArgumentException(
                    "OceanPay đã được kích hoạt"
            );
        }

        /*
         * Phải xác minh email trước.
         */
        if (
                !oceanWalletOtpService
                        .hasValidVerifiedOtp(
                                authId
                        )
        ) {
            throw new IllegalArgumentException(
                    "Phiên xác minh email không hợp lệ hoặc đã hết hạn"
            );
        }

        /*
         * PIN và xác nhận PIN phải giống nhau.
         */
        if (
                !request.getPin()
                        .equals(
                                request.getConfirmPin()
                        )
        ) {
            throw new IllegalArgumentException(
                    "Mã PIN xác nhận không khớp"
            );
        }

        String identificationNumber =
                request.getIdentificationNumber()
                        .trim();

        /*
         * Một CCCD chỉ được dùng cho một OceanPay.
         */
        if (
                oceanWalletRepository
                        .existsByIdentificationNumber(
                                identificationNumber
                        )
        ) {
            throw new IllegalArgumentException(
                    "Số CCCD này đã được sử dụng để kích hoạt OceanPay"
            );
        }

        /*
         * Lưu ảnh mặt trước.
         */
        String frontImagePath =
                oceanWalletFileService
                        .saveCccdImage(
                                authId,
                                cccdFront,
                                "front"
                        );

        /*
         * Lưu ảnh mặt sau.
         */
        String backImagePath =
                oceanWalletFileService
                        .saveCccdImage(
                                authId,
                                cccdBack,
                                "back"
                        );

        /*
         * Cập nhật thông tin định danh.
         */
        wallet.setFullName(
                request.getFullName()
                        .trim()
        );

        wallet.setIdentificationNumber(
                identificationNumber
        );

        wallet.setDateOfBirth(
                request.getDateOfBirth()
        );

        wallet.setCccdFrontImage(
                frontImagePath
        );

        wallet.setCccdBackImage(
                backImagePath
        );

        /*
         * BCrypt PIN.
         */
        wallet.setPinHash(
                passwordEncoder.encode(
                        request.getPin()
                )
        );

        /*
         * Kích hoạt.
         */
        wallet.setStatus(
                WalletStatus.ACTIVE
        );

        wallet.setActivatedAt(
                LocalDateTime.now()
        );

        OceanWallet savedWallet =
                oceanWalletRepository.save(
                        wallet
                );

        /*
         * OTP không còn được sử dụng sau
         * khi kích hoạt thành công.
         */
        oceanWalletOtpService.clearOtp(
                authId
        );

        return OceanWalletActivationResponseDTO
                .builder()
                .walletId(
                        savedWallet.getWalletId()
                )
                .status(
                        savedWallet.getStatus()
                )
                .activated(true)
                .activatedAt(
                        savedWallet.getActivatedAt()
                )
                .message(
                        "Kích hoạt OceanPay thành công"
                )
                .build();
    }

    private OceanWallet createInitialWallet(
            Long authId
    ) {

        OceanWallet wallet =
                OceanWallet.builder()
                        .authId(authId)
                        .balance(
                                BigDecimal.ZERO
                        )
                        .status(
                                WalletStatus.PENDING_ACTIVATION
                        )
                        .build();

        return oceanWalletRepository.save(
                wallet
        );
    }

    /*
     * Ví dụ:
     *
     * huynhtram@gmail.com
     * ->
     * hu***@gmail.com
     */
    private String maskEmail(
            String email
    ) {

        int atIndex =
                email.indexOf("@");

        if (atIndex < 0) {
            return "***";
        }

        if (atIndex <= 2) {
            return "***"
                    + email.substring(
                            atIndex
                    );
        }

        return email.substring(
                0,
                2
        )
                + "***"
                + email.substring(
                        atIndex
                );
    }

    private void validateAuthId(
            Long authId
    ) {

        if (authId == null || authId <= 0) {
            throw new IllegalArgumentException(
                    "Không xác định được người dùng"
            );
        }
    }
}