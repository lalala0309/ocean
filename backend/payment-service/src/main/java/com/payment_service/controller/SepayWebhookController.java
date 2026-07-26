package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment_service.dto.SepayWebhookRequestDTO;
import com.payment_service.service.SepayWebhookService;

import java.util.Map;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payments/webhook")
@RequiredArgsConstructor
public class SepayWebhookController {

    private final SepayWebhookService sepayWebhookService;
    private final ObjectMapper objectMapper;

    @PostMapping("/sepay")
    public ResponseEntity<Map<String, Boolean>> receiveWebhook(
                @RequestBody String rawPayload
    ) throws JsonProcessingException {

        SepayWebhookRequestDTO request =
                objectMapper.readValue(
                        rawPayload,
                        SepayWebhookRequestDTO.class
                );

        sepayWebhookService.processWebhook(
                request,
                rawPayload
        );

        return ResponseEntity.ok(
                Map.of("success", true)
        );
    }
}