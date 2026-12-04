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

/**
 * Controller quản lý dữ liệu đơn vị hành chính.
 *
 * Bao gồm:
 * - Tra cứu tỉnh, thành phố.
 * - Tra cứu xã, phường.
 * - Tra cứu địa chỉ theo mã đơn vị hành chính.
 * - Tra cứu địa chỉ hàng loạt.
 * - Xác định khu vực từ tọa độ GPS.
 */
@RestController
@RequestMapping("/api/areas")
@RequiredArgsConstructor
public class AreaController {

    // ==================================================
    // SERVICE DEPENDENCIES
    // ==================================================

    private final AreaService areaService;

    private final CommuneBoundaryService communeBoundaryService;

    // ==================================================
    // PROVINCES - TỈNH, THÀNH PHỐ
    // ==================================================

    /**
     * Lấy danh sách toàn bộ tỉnh, thành phố.
     */
    @GetMapping("/provinces")
    public List<ProvinceResponse> getAllProvinces() {

        return areaService.getAllProvinces();
    }

    /**
     * Lấy thông tin tỉnh, thành phố theo mã.
     */
    @GetMapping("/provinces/{code}")
    public ProvinceResponse getProvince(
            @PathVariable String code) {

        return areaService.getProvinceByCode(code);
    }

    /**
     * Tìm kiếm tỉnh, thành phố theo từ khóa.
     */
    @GetMapping("/provinces/search")
    public List<ProvinceResponse> searchProvince(
            @RequestParam String keyword) {

        return areaService.searchProvinces(keyword);
    }

    // ==================================================
    // COMMUNES - XÃ, PHƯỜNG
    // ==================================================

    /**
     * Lấy danh sách xã, phường thuộc một tỉnh, thành phố.
     */
    @GetMapping("/provinces/{code}/communes")
    public List<CommuneResponse> getCommunesByProvince(
            @PathVariable String code) {

        return areaService.getCommunesByProvince(code);
    }

    /**
     * Lấy danh sách toàn bộ xã, phường.
     */
    @GetMapping("/communes")
    public List<CommuneResponse> getAllCommunes() {

        return areaService.getAllCommunes();
    }

    /**
     * Lấy thông tin xã, phường theo mã.
     */
    @GetMapping("/communes/{code}")
    public CommuneResponse getCommune(
            @PathVariable String code) {

        return areaService.getCommuneByCode(code);
    }

    /**
     * Tìm kiếm xã, phường theo từ khóa.
     */
    @GetMapping("/communes/search")
    public List<CommuneResponse> searchCommunes(
            @RequestParam String keyword) {

        return areaService.searchCommunes(keyword);
    }

    // ==================================================
    // PROVINCES + COMMUNES
    // ==================================================

    /**
     * Lấy toàn bộ dữ liệu tỉnh, thành phố
     * và danh sách xã, phường tương ứng.
     */
    @GetMapping("/full")
    public List<ProvinceWithCommunesResponse> getFullData() {

        return areaService.getFullData();
    }

    // ==================================================
    // ADDRESS LOOKUP - TRA CỨU ĐỊA CHỈ
    // ==================================================

    /**
     * Tra cứu địa chỉ hành chính theo mã xã, phường.
     */
    @GetMapping("/address/{communeCode}")
    public AddressResponse getAddress(
            @PathVariable String communeCode) {

        return areaService.getAddress(communeCode);
    }

    /**
     * Tra cứu nhiều địa chỉ trong một lần gọi API.
     *
     * Giảm số lượng request khi các microservice
     * cần lấy thông tin của nhiều địa chỉ cùng lúc.
     */
    @PostMapping("/addresses/by-commune-codes")
    public List<AddressLookupResponse> getAddresses(
            @RequestBody(required = false) AddressBatchRequest request) {

        List<String> communeCodes = request != null
                && request.getCommuneCodes() != null
                        ? request.getCommuneCodes()
                        : List.of();

        return areaService.getAddresses(communeCodes);
    }

    // ==================================================
    // GPS COORDINATE RESOLUTION
    // ==================================================

    /**
     * Xác định khu vực hành chính từ tọa độ GPS.
     *
     * Sử dụng dữ liệu ranh giới địa lý GeoJSON
     * để xác định tỉnh và xã, phường tương ứng.
     *
     * GET /api/areas/coordinates/resolve
     *
     * Ví dụ:
     * ?latitude=21.035&longitude=105.823
     *
     * @param latitude  Vĩ độ.
     * @param longitude Kinh độ.
     * @return Thông tin khu vực hành chính.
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
