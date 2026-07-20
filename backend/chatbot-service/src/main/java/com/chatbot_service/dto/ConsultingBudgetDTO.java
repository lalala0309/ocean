package com.chatbot_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConsultingBudgetDTO {

    private BigDecimal minPrice;

    private BigDecimal maxPrice;

    /**
     * true:
     * price >= minPrice
     *
     * false:
     * price > minPrice
     *
     * null:
     * khách chưa nói rõ loại cận.
     */
    private Boolean minPriceInclusive;

    /**
     * true:
     * price <= maxPrice
     *
     * false:
     * price < maxPrice
     *
     * null:
     * khách chưa nói rõ loại cận.
     */
    private Boolean maxPriceInclusive;
}