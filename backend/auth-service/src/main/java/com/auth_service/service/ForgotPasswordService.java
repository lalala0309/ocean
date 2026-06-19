package com.auth_service.service;

import java.time.LocalDateTime;
import java.util.Random;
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

    private final AuthUserRepository authUserRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final MailService mailService;
    private final PasswordEncoder passwordEncoder;

    public String sendOtp(ForgotPasswordSendOtpRequestDTO request) {
        AuthUser user = authUserRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email không tồn tại"));

        String otp = String.format("%06d", new Random().nextInt(999999));

        PasswordResetOtp resetOtp = new PasswordResetOtp();
        resetOtp.setEmail(user.getEmail());
        resetOtp.setOtpCode(otp);
        resetOtp.setVerified(false);
        resetOtp.setUsed(false);
        resetOtp.setCreatedAt(LocalDateTime.now());
        resetOtp.setExpiresAt(LocalDateTime.now().plusMinutes(5));

        otpRepository.save(resetOtp);

        mailService.sendOtpEmail(user.getEmail(), otp);

        return "Mã OTP đã được gửi đến email của bạn";
    }

    public String verifyOtp(ForgotPasswordVerifyOtpRequestDTO request) {
        PasswordResetOtp resetOtp = otpRepository
                .findTopByEmailAndOtpCodeAndUsedFalseOrderByCreatedAtDesc(
                        request.getEmail(),
                        request.getOtpCode())
                .orElseThrow(() -> new RuntimeException("Mã OTP không đúng"));

        if (resetOtp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Mã OTP đã hết hạn");
        }

        String resetToken = UUID.randomUUID().toString();

        resetOtp.setVerified(true);
        resetOtp.setResetToken(resetToken);
        otpRepository.save(resetOtp);

        return resetToken;
    }

    public String resetPassword(ForgotPasswordResetRequestDTO request) {
        PasswordResetOtp resetOtp = otpRepository
                .findTopByEmailAndResetTokenAndVerifiedTrueAndUsedFalseOrderByCreatedAtDesc(
                        request.getEmail(),
                        request.getResetToken())
                .orElseThrow(() -> new RuntimeException("Token đặt lại mật khẩu không hợp lệ"));

        if (resetOtp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Token đặt lại mật khẩu đã hết hạn");
        }

        AuthUser user = authUserRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email không tồn tại"));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedAt(LocalDateTime.now());
        authUserRepository.save(user);

        resetOtp.setUsed(true);
        otpRepository.save(resetOtp);

        return "Đặt lại mật khẩu thành công";
    }
}