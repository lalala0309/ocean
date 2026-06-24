package com.search_service.dto;

import java.math.BigDecimal;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MapProviderSearchRequestDTO {

    private Double longitude;
    private Double latitude;

    private Long serviceCategoryId;

    private Double radiusKm;

    private BigDecimal minPrice;
    private BigDecimal maxPrice;
}