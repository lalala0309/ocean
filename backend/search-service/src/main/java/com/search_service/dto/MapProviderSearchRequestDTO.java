
package com.search_service.dto;

import java.math.BigDecimal;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MapProviderSearchRequestDTO {

    private Double longitude;
    private Double latitude;

    // Danh mục được khách chọn
    private Long serviceCategoryId;

    // Từ khóa tên dịch vụ khách nhập
    private String keyword;

    private Double radiusKm;

    private BigDecimal minPrice;
    private BigDecimal maxPrice;

    // Lọc nhà cung cấp có rating >= minRating
    private Double minRating;

    // NEAREST, RATING_DESC, PRICE_ASC, PRICE_DESC, BEST_MATCH
    private String sort;

    // Giới hạn số lượng kết quả, ví dụ top 10
    private Integer limit;
}
