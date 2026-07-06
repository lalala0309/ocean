package com.complaint_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserInfoResponse {

    private Long authId;

    private String fullName;

    private String avatarUrl;
}