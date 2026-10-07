package com.payment_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWallet;

import jakarta.persistence.LockModeType;

@Repository
public interface OceanWalletRepository
        extends JpaRepository<
                OceanWallet,
                Long
        > {

    Optional<OceanWallet> findByAuthId(
            Long authId
    );

    boolean existsByAuthId(
            Long authId
    );

    boolean existsByIdentificationNumber(
            String identificationNumber
    );

    /*
     * =========================================================
     * LOCK WALLET KHI THAY ĐỔI BALANCE
     * =========================================================
     */
    @Lock(
            LockModeType.PESSIMISTIC_WRITE
    )
    @Query("""
            SELECT wallet
            FROM OceanWallet wallet
            WHERE wallet.walletId = :walletId
            """)
    Optional<OceanWallet> findByWalletIdForUpdate(
            @Param("walletId")
            Long walletId
    );
}