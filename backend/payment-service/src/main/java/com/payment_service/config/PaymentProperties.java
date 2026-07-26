package com.payment_service.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Data;

@Data
@Component
@ConfigurationProperties(prefix = "payment.bank")
public class PaymentProperties {
    private String code;
    private String accountNumber;
    private String accountName;
}