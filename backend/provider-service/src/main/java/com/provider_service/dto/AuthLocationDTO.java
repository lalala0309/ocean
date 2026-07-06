package com.provider_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuthLocationDTO {

    private Long authId;
    private Double longitude;
    private Double latitude;
}
