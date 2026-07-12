package com.recommendation_service.dto;

import com.recommendation_service.enums.InteractionType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InteractionDataDTO {
    private Integer userId;
    private Integer serviceId;
    private InteractionType type;
    private Double weight;
}