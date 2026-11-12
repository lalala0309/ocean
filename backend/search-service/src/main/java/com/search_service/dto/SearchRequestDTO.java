
package com.search_service.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;

@Data
public class SearchRequestDTO {

    // Các trường tìm kiếm hiện tại
    private String provinceCode;
    private String communeCode;
    private String keyword;
    private Long adminCategoryId;
    private List<Long> providerIds;
    private BigDecimal radiusKm;

    // Giữ lại để tương thích với luồng cũ
    private String priceRange;

    // ======================================
    // BỘ LỌC MỚI
    // ======================================

    // Giá thấp nhất khách muốn tìm
    private BigDecimal minPrice;

    // Giá cao nhất khách muốn tìm
    private BigDecimal maxPrice;

    // true: chỉ lấy dịch vụ có ưu đãi
    // false/null: không giới hạn ưu đãi
    private Boolean hasDiscount;

    // ======================================
    // SẮP XẾP MỚI
    // RELEVANCE | POPULAR | PRICE_ASC | PRICE_DESC
    // ======================================
    private String sortBy = "RELEVANCE";

    // Phân trang hiện tại
    private int page = 0;
    private int size = 20;
}
