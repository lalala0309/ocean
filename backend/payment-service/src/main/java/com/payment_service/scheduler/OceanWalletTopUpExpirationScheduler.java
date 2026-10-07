package com.payment_service.scheduler;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;
import com.payment_service.repository.OceanWalletTransactionRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OceanWalletTopUpExpirationScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(
                    OceanWalletTopUpExpirationScheduler.class
            );

    private final OceanWalletTransactionRepository
            transactionRepository;

    /*
     * =========================================================
     * THỜI GIAN HẾT HẠN PHIÊN NẠP TIỀN
     * =========================================================
     *
     * Default:
     *
     * 15 phút.
     */
    @Value(
            "${payment.oceanpay-topup.pending-expire-minutes:15}"
    )
    private long pendingExpireMinutes;

    /*
     * =========================================================
     * TỰ ĐỘNG EXPIRE TOP UP PENDING
     * =========================================================
     *
     * Scheduler này CHỈ xử lý:
     *
     * OceanWalletTransaction
     * +
     * TOP_UP
     * +
     * PENDING
     *
     * Không liên quan PaymentExpireScheduler.
     *
     * Mặc định chạy mỗi 60 giây.
     */
    @Scheduled(
            fixedDelayString =
                    "${payment.oceanpay-topup.expire-check-ms:60000}"
    )
    @Transactional
    public void expirePendingTopUps() {

        LocalDateTime expiredBefore =
                LocalDateTime.now()
                        .minusMinutes(
                                pendingExpireMinutes
                        );

        /*
         * Ví dụ:
         *
         * hiện tại: 15:30
         * thời hạn: 15 phút
         *
         * expiredBefore = 15:15
         *
         * Mọi TOP_UP PENDING được tạo trước
         * 15:15 sẽ được xem là hết hạn.
         */
        List<OceanWalletTransaction> transactions =
                transactionRepository
                        .findByTransactionTypeAndStatusAndCreatedAtBefore(
                                WalletTransactionType.TOP_UP,
                                WalletTransactionStatus.PENDING,
                                expiredBefore
                        );

        if (
                transactions.isEmpty()
        ) {
            return;
        }

        int expiredCount =
                0;

        for (
                OceanWalletTransaction transaction :
                transactions
        ) {

            /*
             * Kiểm tra lại trạng thái trước khi đổi.
             *
             * Chỉ PENDING mới được EXPIRED.
             */
            if (
                    transaction.getStatus()
                            != WalletTransactionStatus.PENDING
            ) {
                continue;
            }

            transaction.setStatus(
                    WalletTransactionStatus.EXPIRED
            );

            expiredCount++;
        }

        if (
                expiredCount <= 0
        ) {
            return;
        }

        transactionRepository.saveAll(
                transactions
        );

        log.info(
                "OceanPay top-up expiration completed: found={}, expired={}",
                transactions.size(),
                expiredCount
        );
    }
}