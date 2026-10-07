package com.payment_service.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletBankAccountResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletBankAccount;
import com.payment_service.repository.OceanWalletBankAccountRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletBankAccountService {

    private final OceanWalletService
            oceanWalletService;

    private final OceanWalletBankAccountRepository
            bankAccountRepository;

    /*
     * =========================================================
     * LẤY DANH SÁCH TÀI KHOẢN NGÂN HÀNG ĐANG LIÊN KẾT
     * =========================================================
     *
     * Chỉ trả các tài khoản active = true.
     *
     * Tài khoản sau khi hủy liên kết qua SePay vẫn được giữ
     * trong DB để phục vụ lịch sử / đối soát, nhưng không còn
     * xuất hiện trên giao diện OceanPay.
     */
    @Transactional(readOnly = true)
    public List<OceanWalletBankAccountResponseDTO>
    getMyBankAccounts(
            Long authId
    ) {

        OceanWallet wallet =
                oceanWalletService.getWalletEntity(
                        authId
                );

        return bankAccountRepository
                .findByWalletIdOrderByCreatedAtDesc(
                        wallet.getWalletId()
                )
                .stream()
                .filter(
                        account ->
                                Boolean.TRUE.equals(
                                        account.getActive()
                                )
                )
                .map(
                        this::toResponseDTO
                )
                .toList();
    }

    /*
     * =========================================================
     * ENTITY -> DTO
     * =========================================================
     */
    private OceanWalletBankAccountResponseDTO
    toResponseDTO(
            OceanWalletBankAccount account
    ) {

        return OceanWalletBankAccountResponseDTO
                .builder()
                .bankAccountId(
                        account.getBankAccountId()
                )
                .bankAccountXid(
                        account.getBankAccountXid()
                )
                .bankCode(
                        account.getBankCode()
                )
                .bankName(
                        account.getBankName()
                )
                .accountNumber(
                        account.getAccountNumber()
                )
                .accountHolderName(
                        account.getAccountHolderName()
                )
                .active(
                        account.getActive()
                )
                .linkedAt(
                        account.getLinkedAt()
                )
                .build();
    }
}