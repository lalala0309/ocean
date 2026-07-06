package com.chat_service.dto.client.auth;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserInfoResponse {

    private Long authId;
    private String fullName;
    private String email;
    private String phone;
    private String avatarUrl;

    private String roleName;
    private String roleDisplay;

    private String status;
}
