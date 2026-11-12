package com.provider_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderServiceAreaResponseDTO {

    private Long id;

    private Long providerId;

    private String provinceCode;

    private String provinceName;

    private String communeCode;

    private String communeName;

    private Boolean isActive;
}