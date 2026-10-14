package com.payment_service.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payment_service.dto.SePayBankHubTransactionIpnDTO;
import com.payment_service.service.OceanWalletWithdrawWebhookService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(
        "/api/wallet/withdraw/webhook"
)
@RequiredArgsConstructor
public class OceanWalletWithdrawWebhookController {

    private final OceanWalletWithdrawWebhookService
            webhookService;

    /*
     * POST
     *
     * /api/wallet/withdraw/webhook/sepay
     */
    @PostMapping("/sepay")
    public ResponseEntity<
            Map<String, Object>
    > receiveSePayWebhook(

            @RequestHeader(
                    value = "Authorization",
                    required = false
            )
            String authorization,

            @RequestBody
            SePayBankHubTransactionIpnDTO ipnDTO
    ) {

        /*
         * Validate API key.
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
                            Map.of(
                                    "success",
                                    false,
                                    "message",
                                    "IPN không được xác thực"
                            )
                    );
        }

        String message =
                webhookService
                        .handleWebhook(
                                ipnDTO
                        );

        return ResponseEntity.ok(
                Map.of(
                        "success",
                        true,
                        "message",
                        message
                )
        );
    }
}