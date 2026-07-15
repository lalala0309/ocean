package com.recommendation_service.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InteractionSignalRequestDTO {

    private String source;

    private Integer count;
}