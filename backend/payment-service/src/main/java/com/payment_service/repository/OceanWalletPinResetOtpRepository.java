package com.payment_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletPinResetOtp;

@Repository
public interface OceanWalletPinResetOtpRepository
        extends JpaRepository<
                OceanWalletPinResetOtp,
                Long
        > {

    Optional<OceanWalletPinResetOtp>
    findFirstByAuthIdAndUsedFalseOrderByCreatedAtDesc(
            Long authId
    );
}