package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class AuthLocationDTO {

    private Long authId;
    private Double longitude;
    private Double latitude;
}