package com.provider_service.dto.chat;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ProviderEmployeeChatInfoResponseDTO {

    private Long employeeId;
    private Long providerId;
    private Long userId;
    private String displayName;
    private String avatarUrl;
    private String workStatus;
    private Boolean active;
    private String shopName;

}
