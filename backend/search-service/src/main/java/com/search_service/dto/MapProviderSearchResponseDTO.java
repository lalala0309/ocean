package com.search_service.dto;

import java.util.List;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder(toBuilder = true)
public class MapProviderSearchResponseDTO {

    private Long providerId;
    private Long userId;
    private String providerType;
    private Integer serviceCount;

    private String shopName;
    private String avatarUrl;

    private Double longitude;
    private Double latitude;
    private Double distanceKm;
    private Double routeDistanceKm;

    private Long minPrice;
    private Double ratingAvg;
    private Integer ratingCount;
    private Boolean isOpen;

    private List<MapPackageSearchDTO> packages;
}