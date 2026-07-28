package com.chatbot_service.dto;

import com.chatbot_service.enums.ServiceDiscoverySort;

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
public class ServiceDiscoveryFiltersDTO {

    private Long minPrice;

    private Long maxPrice;

    private Boolean minPriceInclusive;

    private Boolean maxPriceInclusive;

    private Double minRating;

    private Double maxDistanceKm;

    private ServiceDiscoverySort sort;
}