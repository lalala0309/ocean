package com.provider_service.dto;

import lombok.Data;

@Data
public class ProvinceResponse {

    private Integer id;
    private String code;
    private String name;
    private String administrativeLevel;
}
