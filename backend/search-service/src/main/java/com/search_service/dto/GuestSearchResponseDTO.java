package com.search_service.dto;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GuestSearchResponseDTO {

    private List<ProviderSearchItemDTO> providers;
    private List<PublicPackageSearchDTO> packages;

    private long totalProviders;
    private long totalPackages;
}