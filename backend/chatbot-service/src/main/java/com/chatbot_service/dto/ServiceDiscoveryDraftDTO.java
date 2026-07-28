package com.chatbot_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServiceDiscoveryDraftDTO {

    private String need;

    private String problem;

    private String spaceType;

    private String area;

    private String quantity;

    private String targetObject;

    private String budget;

    private String urgency;

    @Builder.Default
    private ServiceDiscoverySelectedServiceDTO selectedService =
            new ServiceDiscoverySelectedServiceDTO();

    @Builder.Default
    private ServiceDiscoveryFiltersDTO filters =
            new ServiceDiscoveryFiltersDTO();
}