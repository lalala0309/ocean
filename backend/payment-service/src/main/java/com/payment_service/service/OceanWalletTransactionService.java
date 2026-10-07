package com.payment_service.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletTransactionDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.entity.OceanWalletTransaction;
import com.payment_service.repository.OceanWalletTransactionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletTransactionService {

    private final OceanWalletService
            oceanWalletService;

    private final OceanWalletTransactionRepository
            transactionRepository;

    /*
     * =========================================================
     * DANH SÁCH GIAO DỊCH
     * =========================================================
     */
    @Transactional(readOnly = true)
    public Page<OceanWalletTransactionDTO> getMyTransactions(
            Long authId,
            int page,
            int size
    ) {

        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        int safePage =
                Math.max(
                        page,
                        0
                );

        int safeSize =
                Math.min(
                        Math.max(
                                size,
                                1
                        ),
                        100
                );

        Pageable pageable =
                PageRequest.of(
                        safePage,
                        safeSize
                );

        return transactionRepository
                .findByWalletIdOrderByCreatedAtDesc(
                        wallet.getWalletId(),
                        pageable
                )
                .map(
                        this::toDTO
                );
    }

    /*
     * =========================================================
     * CHI TIẾT GIAO DỊCH
     * =========================================================
     */
    @Transactional(readOnly = true)
    public OceanWalletTransactionDTO getMyTransactionDetail(
            Long authId,
            Long transactionId
    ) {

        if (
                transactionId == null
                        || transactionId <= 0
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không hợp lệ"
            );
        }

        OceanWallet wallet =
                oceanWalletService
                        .getWalletEntity(
                                authId
                        );

        OceanWalletTransaction transaction =
                transactionRepository
                        .findById(
                                transactionId
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "Không tìm thấy giao dịch"
                                        )
                        );

        /*
         * Không cho user đọc giao dịch
         * của ví người khác.
         */
        if (
                transaction.getWalletId()
                        == null
                        || !transaction
                        .getWalletId()
                        .equals(
                                wallet.getWalletId()
                        )
        ) {
            throw new IllegalArgumentException(
                    "Giao dịch không thuộc ví OceanPay hiện tại"
            );
        }

        return toDTO(
                transaction
        );
    }

    /*
     * =========================================================
     * ENTITY -> DTO
     * =========================================================
     */
    private OceanWalletTransactionDTO toDTO(
            OceanWalletTransaction transaction
    ) {

        return OceanWalletTransactionDTO
                .builder()

                .transactionId(
                        transaction.getTransactionId()
                )

                .transactionType(
                        transaction.getTransactionType()
                )

                .source(
                        transaction.getSource()
                )

                .amount(
                        transaction.getAmount()
                )

                .status(
                        transaction.getStatus()
                )

                .referenceCode(
                        transaction.getReferenceCode()
                )

                .externalTransactionId(
                        transaction.getExternalTransactionId()
                )

                .createdAt(
                        transaction.getCreatedAt()
                )

                .build();
    }
}