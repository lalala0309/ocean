package com.provider_service.dto;

import java.util.List;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateProviderServiceAreasRequestDTO {

    private List<ProviderServiceAreaItemDTO> areas;
}