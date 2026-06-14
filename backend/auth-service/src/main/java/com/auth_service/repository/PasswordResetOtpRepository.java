package com.auth_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.PasswordResetOtp;

@Repository
public interface PasswordResetOtpRepository
        extends JpaRepository<PasswordResetOtp, Long> {

    Optional<PasswordResetOtp> findTopByEmailAndOtpCodeAndUsedFalseOrderByCreatedAtDesc(
            String email,
            String otpCode
    );

    Optional<PasswordResetOtp> findTopByEmailAndResetTokenAndVerifiedTrueAndUsedFalseOrderByCreatedAtDesc(
            String email,
            String resetToken
    );
}