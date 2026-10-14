package com.payment_service.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(
        prefix = "sepay.bankhub"
)
public class SePayBankHubProperties {

    private String baseUrl;

    private String clientId;

    private String clientSecret;

    private String companyXid;

    private String redirectUrl;

    private String webhookSecret;
}