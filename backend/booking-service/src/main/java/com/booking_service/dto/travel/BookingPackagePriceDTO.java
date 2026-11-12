
package com.booking_service.dto.travel;

import java.math.BigDecimal;

public record BookingPackagePriceDTO(
        Long packageId,
        Long serviceId,
        Long providerId,
        String serviceName,
        String packageName,
        BigDecimal basePrice,
        boolean hasDiscount,
        String discountScope,
        String discountType,
        BigDecimal discountValue,
        BigDecimal discountAmount,
        BigDecimal finalPrice,
        Integer durationMinutes
) {
}
