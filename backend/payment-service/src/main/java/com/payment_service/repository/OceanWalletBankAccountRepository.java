package com.payment_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.OceanWalletBankAccount;

@Repository
public interface OceanWalletBankAccountRepository
        extends JpaRepository<OceanWalletBankAccount, Long> {

    /*
     * =========================================================
     * LẤY TẤT CẢ TÀI KHOẢN NGÂN HÀNG CỦA MỘT VÍ
     * =========================================================
     */
    List<OceanWalletBankAccount>
    findByWalletIdOrderByCreatedAtDesc(
            Long walletId
    );

    /*
     * =========================================================
     * LẤY CÁC TÀI KHOẢN NGÂN HÀNG ĐANG HOẠT ĐỘNG CỦA VÍ
     * =========================================================
     */
    List<OceanWalletBankAccount>
    findByWalletIdAndActiveTrueOrderByCreatedAtDesc(
            Long walletId
    );

    /*
     * =========================================================
     * TÌM TÀI KHOẢN THEO BANK ACCOUNT XID CỦA SEPAY
     *
     * Dùng khi nhận webhook:
     * BANK_ACCOUNT_LINKED
     * BANK_ACCOUNT_UNLINKED
     * BANK_ACCOUNT_INACTIVATED
     * =========================================================
     */
    Optional<OceanWalletBankAccount>
    findByBankAccountXid(
            String bankAccountXid
    );

    /*
     * =========================================================
     * TÌM TÀI KHOẢN CỤ THỂ THUỘC MỘT VÍ
     *
     * Dùng để đảm bảo tài khoản ngân hàng thuộc đúng wallet.
     * =========================================================
     */
    Optional<OceanWalletBankAccount>
    findByWalletIdAndBankAccountXid(
            Long walletId,
            String bankAccountXid
    );
}