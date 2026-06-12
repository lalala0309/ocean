package com.search_service.dto;

import java.math.BigDecimal;
import java.util.Map;

import lombok.Data;

@Data
public class SaveSearchHistoryDTO {
    private Long userId; // null nếu chưa đăng nhập
    private String keyword;
    private BigDecimal radiusKm;
    private String category;
    private Integer resultCount;
    private Map<String, String> filters; // filterKey -> filterValue
}
