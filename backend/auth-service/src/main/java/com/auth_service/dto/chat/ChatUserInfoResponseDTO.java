package com.auth_service.dto.chat;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ChatUserInfoResponseDTO {

    private Long authId;
    private String fullName;
    private String email;
    private String phone;
    private String avatarUrl;
    private String roleName;
    private String roleDisplay;
    private String status;
}
