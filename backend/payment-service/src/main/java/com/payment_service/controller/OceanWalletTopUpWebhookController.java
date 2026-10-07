package com.payment_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payment_service.dto.SePayTransactionWebhookDTO;
import com.payment_service.dto.SePayTransactionWebhookResponseDTO;
import com.payment_service.service.OceanWalletTopUpWebhookService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(
        "/api/wallet/top-up/webhook"
)
@RequiredArgsConstructor
public class OceanWalletTopUpWebhookController {

    private final OceanWalletTopUpWebhookService
            webhookService;

    /*
     * =========================================================
     * WEBHOOK NHẬN GIAO DỊCH TỪ SEPAY
     * =========================================================
     *
     * POST
     *
     * /api/wallet/top-up/webhook/sepay
     */
    @PostMapping(
            "/sepay"
    )
    public ResponseEntity<
            SePayTransactionWebhookResponseDTO
    > receiveSePayWebhook(

            @RequestHeader(
                    value = "Authorization",
                    required = false
            )
            String authorization,

            @RequestBody
            SePayTransactionWebhookDTO webhook
    ) {

        /*
         * =====================================================
         * 1. KIỂM TRA API KEY
         * =====================================================
         */
        if (
                !webhookService
                        .isValidAuthorization(
                                authorization
                        )
        ) {

            return ResponseEntity
                    .status(
                            HttpStatus.UNAUTHORIZED
                    )
                    .body(
                            SePayTransactionWebhookResponseDTO
                                    .builder()
                                    .success(false)
                                    .message(
                                            "Webhook không được xác thực"
                                    )
                                    .build()
                    );
        }

        /*
         * =====================================================
         * 2. XỬ LÝ
         * =====================================================
         */
        String message =
                webhookService
                        .handleWebhook(
                                webhook
                        );

        /*
         * =====================================================
         * 3. RESPONSE
         * =====================================================
         */
        return ResponseEntity.ok(
                SePayTransactionWebhookResponseDTO
                        .builder()
                        .success(true)
                        .message(
                                message
                        )
                        .build()
        );
    }
}