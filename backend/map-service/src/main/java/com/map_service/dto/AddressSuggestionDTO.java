package com.map_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AddressSuggestionDTO {

    private String placeId;

    private String description;

    private String mainText;

    private String secondaryText;

    private String commune;

    private String province;

    private Double distanceMeters;
}