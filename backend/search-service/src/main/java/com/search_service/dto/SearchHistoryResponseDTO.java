package com.search_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SearchHistoryResponseDTO {

    private Long historyId;
    private String keyword;

    private Long adminCategoryId;

    private String provinceCode;
    private String communeCode;

    private BigDecimal radiusKm;
    private String priceRange;

    private Integer resultCount;
    private LocalDateTime searchedAt;
}
