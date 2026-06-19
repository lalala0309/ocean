package com.area_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommuneResponse {

    private Integer id;

    private String code;

    private String name;

    private String administrativeLevel;

    private String provinceCode;

    private String provinceName;
}
