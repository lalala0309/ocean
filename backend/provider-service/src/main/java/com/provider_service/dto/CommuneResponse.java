package com.provider_service.dto;

import lombok.Data;

@Data
public class CommuneResponse {

    private Integer id;
    private String code;
    private String name;
    private String administrativeLevel;
    private String provinceCode;
    private String provinceName;
}
