package com.payment_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletBankLinkSession;

@Repository
public interface OceanWalletBankLinkSessionRepository
        extends JpaRepository<
                OceanWalletBankLinkSession,
                Long
        > {

    Optional<OceanWalletBankLinkSession>
    findByLinkTokenXid(
            String linkTokenXid
    );

    Optional<OceanWalletBankLinkSession>
    findByLinkSessionXid(
            String linkSessionXid
    );
}