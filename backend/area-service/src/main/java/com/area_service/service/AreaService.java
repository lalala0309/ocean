package com.area_service.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.area_service.dto.AddressLookupResponse;
import com.area_service.dto.AddressResponse;
import com.area_service.dto.CommuneResponse;
import com.area_service.dto.ProvinceResponse;
import com.area_service.dto.ProvinceWithCommunesResponse;
import com.area_service.entity.Commune;
import com.area_service.entity.Province;
import com.area_service.repository.CommuneRepository;
import com.area_service.repository.ProvinceRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AreaService {

    private final ProvinceRepository provinceRepository;
    private final CommuneRepository communeRepository;

    /*
     * ==========================
     * PROVINCES
     * ==========================
     */

    public List<ProvinceResponse> getAllProvinces() {
        return provinceRepository.findAll()
                .stream()
                .map(this::toProvinceResponse)
                .toList();
    }

    public ProvinceResponse getProvinceByCode(String code) {
        return provinceRepository.findByCode(code)
                .map(this::toProvinceResponse)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tỉnh/thành phố"));
    }

    public List<ProvinceResponse> searchProvinces(String keyword) {
        return provinceRepository.findByNameContainingIgnoreCase(keyword)
                .stream()
                .map(this::toProvinceResponse)
                .toList();
    }

    /*
     * ==========================
     * COMMUNES
     * ==========================
     */

    public List<CommuneResponse> getCommunesByProvince(String provinceCode) {
        return communeRepository.findByProvince_Code(provinceCode)
                .stream()
                .map(this::toCommuneResponse)
                .toList();
    }

    public List<CommuneResponse> getAllCommunes() {
        return communeRepository.findAll()
                .stream()
                .map(this::toCommuneResponse)
                .toList();
    }

    public CommuneResponse getCommuneByCode(String code) {
        return communeRepository.findByCode(code)
                .map(this::toCommuneResponse)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy phường/xã"));
    }

    public List<CommuneResponse> searchCommunes(String keyword) {
        return communeRepository.findByNameContainingIgnoreCase(keyword)
                .stream()
                .map(this::toCommuneResponse)
                .toList();
    }

    /*
     * ==========================
     * PROVINCES + COMMUNES
     * ==========================
     */

    public List<ProvinceWithCommunesResponse> getFullData() {
        return provinceRepository.findAllWithCommunes()
                .stream()
                .map(province -> ProvinceWithCommunesResponse.builder()
                        .id(province.getAreaId())
                        .code(province.getCode())
                        .name(province.getName())
                        .administrativeLevel(province.getAdministrativeLevel())
                        .communes(
                                province.getCommunes()
                                        .stream()
                                        .map(this::toCommuneResponse)
                                        .toList())
                        .build())
                .toList();
    }

    /*
     * ==========================
     * ADDRESS LOOKUP
     * ==========================
     */

    public AddressResponse getAddress(String communeCode) {
        Commune commune = communeRepository.findByCode(communeCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy phường/xã"));

        Province province = commune.getProvince();

        if (province == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Phường/xã chưa có thông tin tỉnh/thành phố");
        }

        return AddressResponse.builder()
                .province(
                        AddressResponse.ProvinceInfo.builder()
                                .id(province.getAreaId())
                                .code(province.getCode())
                                .name(province.getName())
                                .build())
                .commune(
                        AddressResponse.CommuneInfo.builder()
                                .id(commune.getAreaId())
                                .code(commune.getCode())
                                .name(commune.getName())
                                .build())
                .build();
    }

    public List<AddressLookupResponse> getAddresses(
            List<String> communeCodes) {
        if (communeCodes == null || communeCodes.isEmpty()) {
            return List.of();
        }

        return communeCodes.stream()
                .filter(code -> code != null && !code.isBlank())
                .map(String::trim)
                .distinct()
                .map(code -> AddressLookupResponse.builder()
                        .communeCode(code)
                        .address(getAddress(code))
                        .build())
                .toList();
    }

    /*
     * ==========================
     * MAPPERS
     * ==========================
     */

    private ProvinceResponse toProvinceResponse(Province province) {
        return ProvinceResponse.builder()
                .id(province.getAreaId())
                .code(province.getCode())
                .name(province.getName())
                .administrativeLevel(province.getAdministrativeLevel())
                .build();
    }

    private CommuneResponse toCommuneResponse(Commune commune) {
        Province province = commune.getProvince();

        return CommuneResponse.builder()
                .id(commune.getAreaId())
                .code(commune.getCode())
                .name(commune.getName())
                .administrativeLevel(commune.getAdministrativeLevel())
                .provinceCode(
                        province != null
                                ? province.getCode()
                                : null)
                .provinceName(
                        province != null
                                ? province.getName()
                                : null)
                .build();
    }
}
