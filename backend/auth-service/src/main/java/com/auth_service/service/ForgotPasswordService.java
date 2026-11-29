package com.auth_service.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.auth_service.dto.ForgotPasswordResetRequestDTO;
import com.auth_service.dto.ForgotPasswordSendOtpRequestDTO;
import com.auth_service.dto.ForgotPasswordVerifyOtpRequestDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.entity.PasswordResetOtp;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.repository.PasswordResetOtpRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ForgotPasswordService {

    // Cấu hình thời hạn và bộ sinh mã OTP dùng chung.
    private static final int OTP_EXPIRATION_MINUTES = 5;
    private static final int OTP_RANDOM_BOUND = 999999;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    // Repository và các Service phục vụ đặt lại mật khẩu.
    private final AuthUserRepository authUserRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final MailService mailService;
    private final PasswordEncoder passwordEncoder;

    /**
     * Tạo và gửi mã OTP đặt lại mật khẩu.
     *
     * Chỉ truy vấn email cần sử dụng thay vì tải toàn bộ AuthUser.
     * Giữ nguyên thứ tự lưu OTP, gửi email và trả kết quả.
     */
    public String sendOtp(
            ForgotPasswordSendOtpRequestDTO request) {

        String email = authUserRepository
                .findEmailOnly(request.getEmail())
                .orElseThrow(() -> new RuntimeException(
                        "Email không tồn tại"));

        String otp = generateOtp();

        LocalDateTime now = LocalDateTime.now();

        // Khởi tạo OTP với thời hạn hiệu lực hiện tại.
        PasswordResetOtp resetOtp = new PasswordResetOtp();

        resetOtp.setEmail(email);
        resetOtp.setOtpCode(otp);
        resetOtp.setVerified(false);
        resetOtp.setUsed(false);
        resetOtp.setCreatedAt(now);
        resetOtp.setExpiresAt(
                now.plusMinutes(OTP_EXPIRATION_MINUTES));

        // Lưu OTP trước khi gửi email.
        otpRepository.save(resetOtp);

        // Giữ gửi đồng bộ để bảo toàn cơ chế xử lý lỗi.
        mailService.sendOtpEmail(email, otp);

        return "Mã OTP đã được gửi đến email của bạn";
    }

    /**
     * Xác thực mã OTP và tạo reset token.
     *
     * Chỉ lấy bản ghi OTP phù hợp mới nhất.
     * Giữ nguyên điều kiện kiểm tra và thông báo lỗi.
     */
    public String verifyOtp(
            ForgotPasswordVerifyOtpRequestDTO request) {

        PasswordResetOtp resetOtp = otpRepository
                .findTopByEmailAndOtpCodeAndUsedFalseOrderByCreatedAtDesc(
                        request.getEmail(),
                        request.getOtpCode())
                .orElseThrow(() -> new RuntimeException(
                        "Mã OTP không đúng"));

        // Kiểm tra thời hạn hiệu lực của OTP.
        if (resetOtp.getExpiresAt().isBefore(
                LocalDateTime.now())) {
            throw new RuntimeException(
                    "Mã OTP đã hết hạn");
        }

        // Tạo token phục vụ bước đặt lại mật khẩu.
        String resetToken = UUID.randomUUID().toString();

        resetOtp.setVerified(true);
        resetOtp.setResetToken(resetToken);

        otpRepository.save(resetOtp);

        return resetToken;
    }

    /**
     * Đặt lại mật khẩu bằng reset token đã xác thực.
     *
     * Giữ nguyên cơ chế kiểm tra token, mã hóa mật khẩu
     * và đánh dấu OTP đã sử dụng.
     */
    public String resetPassword(
            ForgotPasswordResetRequestDTO request) {

        PasswordResetOtp resetOtp = otpRepository
                .findTopByEmailAndResetTokenAndVerifiedTrueAndUsedFalseOrderByCreatedAtDesc(
                        request.getEmail(),
                        request.getResetToken())
                .orElseThrow(() -> new RuntimeException(
                        "Token đặt lại mật khẩu không hợp lệ"));

        // Kiểm tra thời hạn của reset token.
        if (resetOtp.getExpiresAt().isBefore(
                LocalDateTime.now())) {
            throw new RuntimeException(
                    "Token đặt lại mật khẩu đã hết hạn");
        }

        // Lấy tài khoản cần cập nhật mật khẩu.
        AuthUser user = authUserRepository
                .findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException(
                        "Email không tồn tại"));

        // Giữ nguyên thuật toán và độ mạnh mã hóa mật khẩu.
        user.setPasswordHash(
                passwordEncoder.encode(
                        request.getNewPassword()));

        user.setUpdatedAt(LocalDateTime.now());

        authUserRepository.save(user);

        // Đánh dấu OTP đã được sử dụng.
        resetOtp.setUsed(true);

        otpRepository.save(resetOtp);

        return "Đặt lại mật khẩu thành công";
    }

    /**
     * Sinh mã OTP gồm 6 chữ số.
     *
     * Tái sử dụng SecureRandom để tránh khởi tạo bộ sinh
     * số ngẫu nhiên mỗi lần gửi OTP và tăng tính bảo mật.
     */
    private String generateOtp() {

        return String.format(
                Locale.ROOT,
                "%06d",
                SECURE_RANDOM.nextInt(OTP_RANDOM_BOUND));
    }
}
