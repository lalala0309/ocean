package com.recommendation_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PersonalizedRecommendationPageDTO {

    private List<RecommendationResponseDTO> content;
   
    private int page;
    private int size;
    private boolean hasNext;
}