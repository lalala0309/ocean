package com.recommendation_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TrainRequestDTO {

    private List<ServiceDataDTO> services;
    
    private List<InteractionDataDTO> interactions;

}