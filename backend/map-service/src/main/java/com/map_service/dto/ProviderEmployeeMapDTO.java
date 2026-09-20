package com.map_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderEmployeeMapDTO {

    private Long employeeId;
    private Long providerId;
    private Long userId;

    private String displayName;
    private String avatarUrl;
    private String workStatus;

    private Boolean isActive;
}