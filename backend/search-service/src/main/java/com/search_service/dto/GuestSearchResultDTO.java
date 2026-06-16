package com.search_service.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GuestSearchResultDTO {

    private Long profileId;
    private Long userId;

    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String phone;

    private Boolean isOpen;
    private BigDecimal ratingAvg;
    private Integer ratingCount;

    private Long serviceCategoryId;
    private String serviceCategoryName;

    private List<PublicPackageSearchDTO> matchedPackages;
}