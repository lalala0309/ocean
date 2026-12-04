package com.payment_service.service;

import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.WalletStatus;
import com.payment_service.enums.WalletTransactionSource;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;
import com.payment_service.repository.OceanWalletRepository;
import com.payment_service.repository.OceanWalletTransactionRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Cộng / trừ ví OceanPay của provider khi quyết toán một đơn.
 *
 * Chạy trong cùng giao dịch với việc tạo ProviderPayout,
 * nên hoặc cả hai cùng thành công, hoặc cùng quay lui.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ProviderWalletSettlementService {

    private final OceanWalletRepository walletRepository;
    private final OceanWalletTransactionRepository transactionRepository;

    /**
     * @param amount số có dấu: dương = cộng ví, âm = trừ ví.
     * @param referenceCode mã duy nhất (dùng payoutCode) để không ghi trùng.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void apply(
            Long authId,
            BigDecimal amount,
            WalletTransactionType type,
            WalletTransactionSource source,
            String referenceCode,
            String description
    ) {

        if (amount == null || amount.signum() == 0) {
            return;
        }

        // Đã ghi giao dịch ví cho khoản này rồi thì bỏ qua.
        if (transactionRepository
                .existsByExternalTransactionId(referenceCode)) {
            return;
        }

        // Tìm ví, chưa có thì tạo ví chờ kích hoạt.
        OceanWallet found = walletRepository
                .findByAuthId(authId)
                .orElseGet(() -> walletRepository.save(
                        OceanWallet.builder()
                                .authId(authId)
                                .balance(BigDecimal.ZERO)
                                .status(WalletStatus.PENDING_ACTIVATION)
                                .build()
                ));

        // Khóa ví khi đổi số dư.
        OceanWallet wallet = walletRepository
                .findByWalletIdForUpdate(found.getWalletId())
                .orElseThrow();

        BigDecimal before = wallet.getBalance();
        BigDecimal after = before.add(amount);

        wallet.setBalance(after);
        walletRepository.save(wallet);

        LocalDateTime now = LocalDateTime.now();

        transactionRepository.save(
                OceanWalletTransaction.builder()
                        .walletId(wallet.getWalletId())
                        .transactionType(type)
                        .source(source)
                        .status(WalletTransactionStatus.SUCCESS)
                        .amount(amount.abs())
                        .balanceBefore(before)
                        .balanceAfter(after)
                        .referenceCode(referenceCode)
                        .externalTransactionId(referenceCode)
                        .description(description)
                        .createdAt(now)
                        .completedAt(now)
                        .build()
        );

        log.info(
                "Ví authId={} {} {} (số dư {} -> {}), mã {}",
                authId,
                amount.signum() > 0 ? "cộng" : "trừ",
                amount.abs(),
                before,
                after,
                referenceCode
        );
    }
}