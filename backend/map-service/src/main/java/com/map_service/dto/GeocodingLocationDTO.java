package com.map_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GeocodingLocationDTO {

    private String placeId;

    private String name;

    private String address;

    private String formattedAddress;

    private Double latitude;

    private Double longitude;

    // Địa giới hành chính hiện tại
    private String commune;

    private String province;

    // Dữ liệu cũ trước thay đổi hành chính
    private String deprecatedAddress;

    private String deprecatedCommune;

    private String deprecatedDistrict;

    private String deprecatedProvince;
}