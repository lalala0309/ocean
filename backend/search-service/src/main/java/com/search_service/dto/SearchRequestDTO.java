package com.search_service.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;

@Data
public class SearchRequestDTO {
    private String provinceCode;
    private String communeCode;
    private String keyword;
    private Long adminCategoryId;
    private List<Long> providerIds;
    private BigDecimal radiusKm;
    private String priceRange; // "low" | "mid" | "high" | "luxury"
    private int page = 0;
    private int size = 20;
}
