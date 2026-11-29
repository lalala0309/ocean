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
public class SearchResultDTO {

    private Long serviceId;
    private String serviceName;
    private String shortDescription;
    private String thumbnail;

    private Long providerId;
    private String providerName;
    private String providerAvatar;
    private String providerAccountStatus;
   
    private Boolean currentOpen;

    private Long adminCategoryId;
    private String adminCategoryName;

    /*
     * Thống kê riêng của dịch vụ.
     */
    private BigDecimal ratingAvg;
    private Long ratingCount;
    private Long bookingCount;

    private BigDecimal distanceKm;

    /*
     * Tên địa phương.
     * Hiện tại có thể chưa dùng.
     */
    private String province;
    private String ward;

    /*
     * Mã địa phương từ provider-service.
     */
    private String provinceCode;
    private String communeCode;

    private BigDecimal minPrice;

    /*
     * Thông tin giảm giá cho frontend.
     */
    private Boolean hasDiscount;

    private String discountScope;

    private String discountType;

    private BigDecimal discountValue;

    private BigDecimal originalMinPrice;

    private BigDecimal discountedMinPrice;

    private LocalDateTime discountEndAt;
}
