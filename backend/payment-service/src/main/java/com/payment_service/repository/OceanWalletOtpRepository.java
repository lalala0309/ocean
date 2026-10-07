package com.payment_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletOtp;

@Repository
public interface OceanWalletOtpRepository
        extends JpaRepository<OceanWalletOtp, Long> {

    Optional<OceanWalletOtp>
    findTopByAuthIdOrderByCreatedAtDesc(
            Long authId
    );

    Optional<OceanWalletOtp>
    findTopByAuthIdAndVerifiedTrueOrderByCreatedAtDesc(
            Long authId
    );

    void deleteByAuthId(
            Long authId
    );
}