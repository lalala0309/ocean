package com.chat_service.dto.client.provider;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProviderEmployeeChatInfoResponse {

    private Long employeeId;
    private Long providerId;
    private Long userId;
    private String displayName;
    private String avatarUrl;
    private String workStatus;
    private Boolean active;
    private String shopName;
}
