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
public class SelectedPackageDTO {

    private Long packageId;

    private String packageName;

    private Long serviceId;

    private Long providerId;
}