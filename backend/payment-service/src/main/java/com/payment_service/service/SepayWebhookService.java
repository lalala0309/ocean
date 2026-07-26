package com.payment_service.service;

import com.payment_service.dto.SepayWebhookRequestDTO;

public interface SepayWebhookService {
    void processWebhook(
            SepayWebhookRequestDTO request,
            String rawPayload
    );
}