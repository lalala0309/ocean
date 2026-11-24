package com.area_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.area_service.dto.AddressBatchRequest;
import com.area_service.dto.AddressLookupResponse;
import com.area_service.dto.AddressResponse;
import com.area_service.dto.CommuneResponse;
import com.area_service.dto.CoordinateAreaResponseDTO;
import com.area_service.dto.ProvinceResponse;
import com.area_service.dto.ProvinceWithCommunesResponse;
import com.area_service.service.AreaService;
import com.area_service.service.CommuneBoundaryService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/areas")
@RequiredArgsConstructor
public class AreaController {

    private final AreaService areaService;
    private final CommuneBoundaryService communeBoundaryService;

    /*
     * ==========================
     * PROVINCES
     * ==========================
     */

    @GetMapping("/provinces")
    public List<ProvinceResponse> getAllProvinces() {
        return areaService.getAllProvinces();
    }

    @GetMapping("/provinces/{code}")
    public ProvinceResponse getProvince(
            @PathVariable String code) {
        return areaService.getProvinceByCode(code);
    }

    @GetMapping("/provinces/search")
    public List<ProvinceResponse> searchProvince(
            @RequestParam String keyword) {
        return areaService.searchProvinces(keyword);
    }

    /*
     * ==========================
     * COMMUNES
     * ==========================
     */

    @GetMapping("/provinces/{code}/communes")
    public List<CommuneResponse> getCommunesByProvince(
            @PathVariable String code) {
        return areaService.getCommunesByProvince(code);
    }

    @GetMapping("/communes")
    public List<CommuneResponse> getAllCommunes() {
        return areaService.getAllCommunes();
    }

    @GetMapping("/communes/{code}")
    public CommuneResponse getCommune(
            @PathVariable String code) {
        return areaService.getCommuneByCode(code);
    }

    @GetMapping("/communes/search")
    public List<CommuneResponse> searchCommunes(
            @RequestParam String keyword) {
        return areaService.searchCommunes(keyword);
    }

    /*
     * ==========================
     * PROVINCES + COMMUNES
     * ==========================
     */

    @GetMapping("/full")
    public List<ProvinceWithCommunesResponse> getFullData() {
        return areaService.getFullData();
    }

    /*
     * ==========================
     * ADDRESS LOOKUP
     * ==========================
     */

    @GetMapping("/address/{communeCode}")
    public AddressResponse getAddress(
            @PathVariable String communeCode) {
        return areaService.getAddress(communeCode);
    }

    @PostMapping("/addresses/by-commune-codes")
    public List<AddressLookupResponse> getAddresses(
            @RequestBody(required = false) AddressBatchRequest request) {
        return areaService.getAddresses(
                request != null && request.getCommuneCodes() != null
                        ? request.getCommuneCodes()
                        : List.of());
    }

    /*
     * ==========================================
     * XÁC ĐỊNH KHU VỰC TỪ TỌA ĐỘ GPS
     * ==========================================
     *
     * GET /api/areas/coordinates/resolve
     *
     * Ví dụ:
     * /api/areas/coordinates/resolve
     * ?latitude=21.035
     * &longitude=105.823
     */

    @GetMapping("/coordinates/resolve")
    public CoordinateAreaResponseDTO resolveCoordinates(
            @RequestParam Double latitude,
            @RequestParam Double longitude) {
        return communeBoundaryService.resolve(
                latitude,
                longitude);
    }
}
