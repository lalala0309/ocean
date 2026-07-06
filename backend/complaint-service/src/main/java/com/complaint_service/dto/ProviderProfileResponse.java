package com.complaint_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProviderProfileResponse {

    private Long profileId;

    private Long userId;

    private String shopName;

    private String providerType;
}