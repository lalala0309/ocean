package com.area_service.dto;

import java.util.List;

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
public class ProvinceWithCommunesResponse {

    private Integer id;

    private String code;

    private String name;

    private String administrativeLevel;

    private List<CommuneResponse> communes;
}
