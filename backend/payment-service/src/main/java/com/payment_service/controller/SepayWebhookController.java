
package com.payment_service.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment_service.dto.SepayWebhookRequestDTO;
import com.payment_service.service.SepayWebhookService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
@RequestMapping("/api/payments/webhook")
@RequiredArgsConstructor
public class SepayWebhookController {

    private final SepayWebhookService sepayWebhookService;

    private final ObjectMapper objectMapper;

    @Value("${sepay.transaction-webhook.api-key}")
    private String webhookApiKey;

    @PostMapping("/sepay")
    public ResponseEntity<Map<String, Boolean>> receiveWebhook(
            @RequestHeader(
                    value = "Authorization",
                    required = false
            ) String authorization,

            @RequestBody String rawPayload
    ) throws JsonProcessingException {

        // ===============================================
        // CHECK SERVER API KEY CONFIGURATION
        // ===============================================

        if (
                webhookApiKey == null
                || webhookApiKey.isBlank()
        ) {

            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("success", false));
        }

        // ===============================================
        // VALIDATE SEPAY AUTHORIZATION HEADER
        // ===============================================

        String expectedAuthorization =
                "Apikey " + webhookApiKey;

        boolean valid =
                authorization != null
                && MessageDigest.isEqual(
                        authorization.getBytes(
                                StandardCharsets.UTF_8
                        ),
                        expectedAuthorization.getBytes(
                                StandardCharsets.UTF_8
                        )
                );

        if (!valid) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false));
        }

        // ===============================================
        // READ SEPAY PAYLOAD
        // ===============================================

        SepayWebhookRequestDTO request =
                objectMapper.readValue(
                        rawPayload,
                        SepayWebhookRequestDTO.class
                );

        // ===============================================
        // PROCESS PAYMENT
        // ===============================================

        sepayWebhookService.processWebhook(
                request,
                rawPayload
        );

        return ResponseEntity.ok(
                Map.of("success", true)
        );
    }
}
