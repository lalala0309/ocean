package com.chatbot_service.dto;

import com.chatbot_service.enums.ServiceDiscoveryAction;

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
public class ServiceDiscoveryArgsDTO {

    private ServiceDiscoveryAction action;

    private String reply;

    @Builder.Default
    private Boolean resetContext = false;

    @Builder.Default
    private ServiceDiscoveryDraftDTO discoveryDraft =
            new ServiceDiscoveryDraftDTO();
}