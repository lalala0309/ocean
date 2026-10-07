package com.payment_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayWebhookEventDTO {

    private Long timestamp;

    private String xid;

    private String version;

    private String event;

    private SePayWebhookMetadataDTO metadata;
}