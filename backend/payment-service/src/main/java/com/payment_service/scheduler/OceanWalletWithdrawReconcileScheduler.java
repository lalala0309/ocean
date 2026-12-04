package com.payment_service.scheduler;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment_service.client.SePaySandboxTransactionClient;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;
import com.payment_service.repository.OceanWalletTransactionRepository;
import com.payment_service.service.OceanWalletWithdrawTransactionService;

import lombok.RequiredArgsConstructor;

/*
 * =========================================================
 * ĐỐI SOÁT LỆNH RÚT TIỀN ĐANG PENDING
 * =========================================================
 *
 * Ngoài IPN, Ocean chủ động hỏi SePay xem giao dịch
 * credit có nội dung chứa mã OWD... đã tồn tại chưa.
 * Nếu có thì hoàn tất lệnh rút (PENDING -> SUCCESS).
 *
 * completeWithdraw idempotent nên IPN và đối soát
 * chạy song song cũng không bị cộng/trừ hai lần.
 * =========================================================
 */
@Component
@RequiredArgsConstructor
public class OceanWalletWithdrawReconcileScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(
                    OceanWalletWithdrawReconcileScheduler.class
            );

    private final OceanWalletTransactionRepository
            transactionRepository;

    private final SePaySandboxTransactionClient
            sePayClient;

    private final OceanWalletWithdrawTransactionService
            withdrawTransactionService;

    private final ObjectMapper objectMapper =
            new ObjectMapper();

    @Value("${payment.withdraw.reconcile.enabled:true}")
    private boolean enabled;

    @Value("${payment.withdraw.reconcile.max-age-minutes:60}")
    private long maxAgeMinutes;

    @Scheduled(
            fixedDelayString =
                    "${payment.withdraw.reconcile.interval-ms:5000}"
    )
    public void reconcilePendingWithdraws() {

        if (!enabled) {
            return;
        }

        LocalDateTime now =
                LocalDateTime.now();

        List<OceanWalletTransaction> pendingList =
                transactionRepository
                        .findByTypeAndStatusAndCreatedAtRange(
                                WalletTransactionType.WITHDRAW,
                                WalletTransactionStatus.PENDING,
                                now.minusMinutes(maxAgeMinutes),
                                now.minusSeconds(3)
                        );

        for (OceanWalletTransaction transaction : pendingList) {

            if (
                    transaction.getCreatedAt() != null
                            && transaction
                            .getCreatedAt()
                            .isBefore(
                                    now.minusMinutes(
                                            maxAgeMinutes
                                    )
                            )
            ) {
                continue;
            }

            try {
                reconcileOne(transaction);
            } catch (Exception exception) {
                log.warn(
                        "Đối soát rút tiền thất bại: ref={}, error={}",
                        transaction.getReferenceCode(),
                        exception.getMessage()
                );
            }
        }
    }

    private void reconcileOne(
            OceanWalletTransaction transaction
    ) throws Exception {

        String referenceCode =
                transaction.getReferenceCode();

        String bankAccountXid =
                transaction.getBankAccountXid();

        if (
                referenceCode == null
                        || referenceCode.isBlank()
                        || bankAccountXid == null
                        || bankAccountXid.isBlank()
        ) {
            return;
        }

        String body =
                sePayClient.getTransactions(
                        bankAccountXid,
                        "credit",
                        referenceCode
                );

        JsonNode data =
                objectMapper
                        .readTree(body)
                        .path("data");

        if (!data.isArray()) {
            return;
        }

        for (JsonNode item : data) {

            String content =
                    item.path("transaction_content")
                            .asText("");

            if (
                    !content
                            .toUpperCase()
                            .contains(
                                    referenceCode.toUpperCase()
                            )
            ) {
                continue;
            }

            String sePayTransactionId =
                    item.path("transaction_id")
                            .asText("");

            if (sePayTransactionId.isBlank()) {
                continue;
            }

            BigDecimal amount =
                    new BigDecimal(
                            item.path("amount")
                                    .asText("0")
                    );

            withdrawTransactionService
                    .completeWithdraw(
                            referenceCode,
                            "SEPAY_BANKHUB_"
                                    + sePayTransactionId,
                            bankAccountXid,
                            amount
                    );

            log.info(
                    "Đối soát rút tiền thành công: ref={}",
                    referenceCode
            );

            return;
        }
    }
}