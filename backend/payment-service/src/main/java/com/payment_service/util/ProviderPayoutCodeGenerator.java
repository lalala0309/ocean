package com.payment_service.util;

import java.util.UUID;

import org.springframework.stereotype.Component;

@Component
public class ProviderPayoutCodeGenerator {

    private static final String PREFIX = "OCEAN-PO-";

    public String generate() {
        String randomPart = UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 10)
                .toUpperCase();

        return PREFIX + randomPart;
    }
}