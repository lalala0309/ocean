package com.payment_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.entity.OceanWalletOtp;
import com.payment_service.repository.OceanWalletOtpRepository;
import com.payment_service.util.OceanWalletOtpGenerator;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletOtpService {

    /*
     * OTP chưa xác minh có hiệu lực 5 phút.
     */
    private static final int OTP_EXPIRE_MINUTES = 5;

    /*
     * Sau khi OTP đúng, user có 15 phút
     * để hoàn thành form kích hoạt.
     */
    private static final int VERIFIED_SESSION_MINUTES = 15;

    /*
     * Tối đa 5 lần nhập OTP sai.
     */
    private static final int MAX_ATTEMPTS = 5;

    private final OceanWalletOtpRepository oceanWalletOtpRepository;
    private final OceanWalletOtpGenerator otpGenerator;

    /*
     * Tạo OTP mới.
     */
    @Transactional
    public OceanWalletOtp createOtp(
            Long authId,
            String email
    ) {

        validateAuthId(authId);

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                    "Không tìm thấy email người dùng"
            );
        }

        /*
         * Xóa OTP trước đó để mỗi user chỉ có
         * một OTP hiện hành.
         */
        oceanWalletOtpRepository.deleteByAuthId(
                authId
        );

        OceanWalletOtp otp = OceanWalletOtp.builder()
                .authId(authId)
                .email(email.trim())
                .otpCode(
                        otpGenerator.generate()
                )
                .expiresAt(
                        LocalDateTime.now()
                                .plusMinutes(
                                        OTP_EXPIRE_MINUTES
                                )
                )
                .verified(false)
                .verifiedAt(null)
                .attemptCount(0)
                .build();

        return oceanWalletOtpRepository.save(
                otp
        );
    }

    /*
     * Kiểm tra OTP người dùng nhập.
     */
    @Transactional
    public void verifyOtp(
            Long authId,
            String inputOtp
    ) {

        validateAuthId(authId);

        if (
                inputOtp == null
                        || inputOtp.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "OTP không được để trống"
            );
        }

        OceanWalletOtp otp = oceanWalletOtpRepository
                .findTopByAuthIdOrderByCreatedAtDesc(
                        authId
                )
                .orElseThrow(
                        () -> new IllegalArgumentException(
                                "Bạn chưa yêu cầu mã OTP"
                        )
                );

        if (Boolean.TRUE.equals(
                otp.getVerified()
        )) {
            throw new IllegalArgumentException(
                    "Mã OTP này đã được xác minh"
            );
        }

        /*
         * Kiểm tra hết hạn.
         */
        if (
                LocalDateTime.now()
                        .isAfter(
                                otp.getExpiresAt()
                        )
        ) {
            throw new IllegalArgumentException(
                    "Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới"
            );
        }

        int currentAttempts =
                otp.getAttemptCount() == null
                        ? 0
                        : otp.getAttemptCount();

        /*
         * Đã sai đủ 5 lần.
         */
        if (currentAttempts >= MAX_ATTEMPTS) {
            throw new IllegalArgumentException(
                    "Bạn đã nhập sai OTP quá số lần cho phép. Vui lòng gửi mã mới"
            );
        }

        /*
         * OTP sai.
         */
        if (
                !otp.getOtpCode()
                        .equals(
                                inputOtp.trim()
                        )
        ) {

            otp.setAttemptCount(
                    currentAttempts + 1
            );

            oceanWalletOtpRepository.save(
                    otp
            );

            throw new IllegalArgumentException(
                    "Mã OTP không chính xác"
            );
        }

        /*
         * OTP chính xác.
         */
        otp.setVerified(true);

        otp.setVerifiedAt(
                LocalDateTime.now()
        );

        oceanWalletOtpRepository.save(
                otp
        );
    }

    /*
     * Kiểm tra user đã verify OTP và
     * phiên verify 15 phút vẫn còn hiệu lực.
     */
    @Transactional(readOnly = true)
    public boolean hasValidVerifiedOtp(
            Long authId
    ) {

        validateAuthId(authId);

        return oceanWalletOtpRepository
                .findTopByAuthIdAndVerifiedTrueOrderByCreatedAtDesc(
                        authId
                )
                .filter(
                        otp ->
                                otp.getVerifiedAt()
                                        != null
                )
                .filter(
                        otp ->
                                LocalDateTime.now()
                                        .isBefore(
                                                otp.getVerifiedAt()
                                                        .plusMinutes(
                                                                VERIFIED_SESSION_MINUTES
                                                        )
                                        )
                )
                .isPresent();
    }

    /*
     * Sau khi kích hoạt ví thành công,
     * OTP không còn giá trị và được xóa.
     */
    @Transactional
    public void clearOtp(Long authId) {

        validateAuthId(authId);

        oceanWalletOtpRepository.deleteByAuthId(
                authId
        );
    }

    private void validateAuthId(Long authId) {

        if (authId == null || authId <= 0) {
            throw new IllegalArgumentException(
                    "Không xác định được người dùng"
            );
        }
    }
}