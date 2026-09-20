package com.provider_service.dto;

import lombok.Data;

@Data
public class UpdateProviderProfileRequestDTO {

    private String shopName;
    private String description;
    private String shopPhone;

    private String avatarUrl;
    private String coverUrl;

    private String addressDetail;
    // code của area-service
    private String provinceCode;
    private String communeCode;
    private Boolean isOpen;
}
