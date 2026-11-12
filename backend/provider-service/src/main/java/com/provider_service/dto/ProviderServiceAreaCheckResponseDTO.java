package com.provider_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderServiceAreaCheckResponseDTO {

    private Long providerId;

    private String provinceCode;

    private String communeCode;

    private Boolean serviceable;
}