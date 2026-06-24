package com.search_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProviderMapInfoDTO {

    private Long profileId;
    private Long userId;

    private String shopName;
    private String avatarUrl;

    private Double ratingAvg;
    private Boolean isOpen;
    private String status;
}