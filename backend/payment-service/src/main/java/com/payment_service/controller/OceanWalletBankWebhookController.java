package com.payment_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payment_service.dto.SePayWebhookEventDTO;
import com.payment_service.service.OceanWalletBankWebhookService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wallet/banks/webhook")
@RequiredArgsConstructor
public class OceanWalletBankWebhookController {

    private final OceanWalletBankWebhookService webhookService;

    /*
     * =========================================================
     * NHẬN WEBHOOK TỪ SEPAY BANK HUB
     * =========================================================
     */
    @PostMapping("/sepay")
    public ResponseEntity<Void> receiveSePayWebhook(
            @RequestHeader(
                    value = "X-Secret-Key",
                    required = false
            )
            String secretKey,

            @RequestBody
            SePayWebhookEventDTO event
    ) {

        /*
         * Kiểm tra Secret Key do SePay gửi.
         */
        if (!webhookService.isValidSecret(secretKey)) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .build();
        }

        /*
         * Xử lý sự kiện webhook.
         */
        webhookService.handleEvent(event);

        /*
         * Trả HTTP 200 để SePay biết webhook
         * đã được Ocean nhận thành công.
         */
        return ResponseEntity.ok().build();
    }
}