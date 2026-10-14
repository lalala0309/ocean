package com.payment_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletBankAccount;

@Repository
public interface OceanWalletBankAccountRepository
        extends JpaRepository<
                OceanWalletBankAccount,
                Long
        > {

    List<OceanWalletBankAccount>
    findByWalletIdOrderByCreatedAtDesc(
            Long walletId
    );

    List<OceanWalletBankAccount>
    findByWalletIdAndActiveTrueOrderByCreatedAtDesc(
            Long walletId
    );

    Optional<OceanWalletBankAccount>
    findByBankAccountXid(
            String bankAccountXid
    );

    Optional<OceanWalletBankAccount>
    findByWalletIdAndBankAccountXid(
            Long walletId,
            String bankAccountXid
    );

    /*
     * Dùng cho withdraw.
     *
     * Bank phải vừa đúng ID
     * vừa thuộc wallet hiện tại.
     */
    Optional<OceanWalletBankAccount>
    findByBankAccountIdAndWalletId(
            Long bankAccountId,
            Long walletId
    );
}