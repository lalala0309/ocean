package com.provider_service.controller;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.provider_service.dto.HomeProviderResponse;
import com.provider_service.dto.ProviderMapInfoDTO;
import com.provider_service.dto.ProviderSearchItemDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderAddressRepository;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.service.ProviderWorkingHourService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class ProviderSearchInternalController {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderAddressRepository providerAddressRepository;
    private final ProviderWorkingHourService providerWorkingHourService;
    
        // =========================================================
        // HOME - LẤY THÔNG TIN NHÀ CUNG CẤP THEO LÔ
        // =========================================================

        @PostMapping("/api/providers/internal/home-profiles")
        public List<HomeProviderResponse> getHomeProfiles(
                @RequestBody List<Long> ids
        ) {

        if (ids == null || ids.isEmpty()) {
                return List.of();
        }

        // Chuẩn hóa danh sách ID và giới hạn số lượng.
        List<Long> validIds = ids.stream()
                .filter(Objects::nonNull)
                .distinct()
                .limit(48)
                .toList();

        if (validIds.isEmpty()) {
                return List.of();
        }

        // Lấy tất cả nhà cung cấp đang hoạt động.
        var profiles = providerProfileRepository
                .findByProfileIdInAndStatus(
                        validIds,
                        "ACTIVE"
                );

        if (profiles.isEmpty()) {
                return List.of();
        }

        // Kiểm tra giờ hoạt động theo lô.
        var openMap = providerWorkingHourService
                .getCurrentOpenByProfiles(profiles);

        // Chuyển sang DTO nhẹ dành cho Home.
        return profiles.stream()
                .map(profile -> new HomeProviderResponse(

                        profile.getProfileId(),

                        profile.getShopName(),

                        profile.getAvatarUrl(),

                        profile.getCoverUrl(),

                        profile.getDescription(),

                        profile.getProviderType(),

                        profile.getStatus(),

                        profile.getStatus(),

                        profile.getIsOpen(),

                        "ORGANIZATION".equalsIgnoreCase(
                                profile.getProviderType()
                        )
                                ? openMap.get(
                                        profile.getProfileId()
                                )
                                : null,

                        profile.getRatingAvg(),

                        profile.getRatingCount(),

                        profile.getBookingCount()

                ))
                .toList();
        }
    // =========================================================
    // SEARCH PROVIDER THEO KEYWORD
    // =========================================================

    @GetMapping("/api/providers/internal/search")
    public List<ProviderSearchItemDTO> searchProviders(
            @RequestParam(required = false) String keyword) {

        String searchKeyword =
                keyword == null ? "" : keyword.trim();

        if (searchKeyword.isBlank()) {
            return List.of();
        }

        return providerProfileRepository
                .searchActiveProvidersByKeyword(
                        searchKeyword,
                        PageRequest.of(0, 12))
                .stream()
                .map(this::toDTO)
                .toList();
    }

    // =========================================================
    // LẤY PROVIDER THEO DANH SÁCH PROFILE ID
    // =========================================================

    @GetMapping("/api/providers/internal/by-ids")
    public List<ProviderSearchItemDTO> getProvidersByIds(
            @RequestParam List<Long> ids) {

        if (ids == null || ids.isEmpty()) {
            return List.of();
        }

        return applyCurrentOpenBatch(
                providerAddressRepository.findProviderSearchItemsByIds(ids));
    }

    // =========================================================
    // SEARCH PROVIDER THEO KHU VỰC
    // =========================================================

    @GetMapping("/api/providers/internal/search/by-location")
    public List<ProviderSearchItemDTO> searchProvidersByLocation(
            @RequestParam(
                    value = "provinceCode",
                    required = false)
            String provinceCode,

            @RequestParam(
                    value = "communeCode",
                    required = false)
            String communeCode) {

        String province =
                provinceCode == null
                        ? ""
                        : provinceCode.trim();

        String commune =
                communeCode == null
                        ? ""
                        : communeCode.trim();

        if (province.isBlank()
                && commune.isBlank()) {
            return List.of();
        }

        return applyCurrentOpenBatch(
                providerAddressRepository.searchProvidersByLocation(
                        province,
                        commune));
    }

    // =========================================================
    // ENTITY -> SEARCH DTO
    // =========================================================

    private ProviderSearchItemDTO toDTO(
            ProviderProfile profile) {

        Boolean currentOpen = null;

        /*
         * Lịch hoạt động chỉ áp dụng cho
         * nhà cung cấp dịch vụ tập thể.
         */
        if ("ORGANIZATION".equalsIgnoreCase(
                profile.getProviderType())) {

            currentOpen =
                    providerWorkingHourService
                            .isCurrentlyOpen(
                                    profile.getUserId());
        }

        return ProviderSearchItemDTO.builder()
                .profileId(profile.getProfileId())
                .userId(profile.getUserId())
                .serviceCategoryId(
                        profile.getServiceCategoryId())
                .shopName(profile.getShopName())
                .description(profile.getDescription())
                .avatarUrl(profile.getAvatarUrl())
                .coverUrl(profile.getCoverUrl())
                .phone(profile.getPhone())

                // Trạng thái tài khoản provider
                .status(profile.getStatus())

                // Trạng thái tạm đóng / mở thủ công
                .isOpen(profile.getIsOpen())

                // Trạng thái mở cửa thực tế theo lịch
                .currentOpen(currentOpen)

                .ratingAvg(profile.getRatingAvg())
                .ratingCount(profile.getRatingCount())
                .build();
    }

    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    private List<ProviderSearchItemDTO> applyCurrentOpenBatch(
            List<ProviderSearchItemDTO> dtos) {

        if (dtos == null || dtos.isEmpty()) {
            return dtos;
        }

        List<Long> ids = dtos.stream()
                .filter(Objects::nonNull)
                .map(ProviderSearchItemDTO::getProfileId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (ids.isEmpty()) {
            return dtos;
        }

        Map<Long, ProviderProfile> profiles = providerProfileRepository
                .findByProfileIdIn(ids)
                .stream()
                .collect(Collectors.toMap(
                        ProviderProfile::getProfileId,
                        profile -> profile,
                        (first, second) -> first));

        Map<Long, Boolean> openMap = providerWorkingHourService
                .getCurrentOpenByProfiles(profiles.values());

        for (ProviderSearchItemDTO dto : dtos) {

            if (dto == null || dto.getProfileId() == null) {
                continue;
            }

            ProviderProfile profile = profiles.get(dto.getProfileId());

            if (profile == null) {
                continue;
            }

            if ("ORGANIZATION".equalsIgnoreCase(profile.getProviderType())) {
                dto.setCurrentOpen(openMap.get(dto.getProfileId()));
            } else {
                dto.setCurrentOpen(null);
            }
        }

        return dtos;
    }

    // =========================================================
    // BỔ SUNG currentOpen CHO DTO TỪ REPOSITORY
    // =========================================================

    private ProviderSearchItemDTO applyCurrentOpen(
            ProviderSearchItemDTO dto) {

        if (dto == null
                || dto.getProfileId() == null) {
            return dto;
        }

        ProviderProfile profile =
                providerProfileRepository
                        .findById(dto.getProfileId())
                        .orElse(null);

        if (profile == null) {
            return dto;
        }

        /*
         * Chỉ ORGANIZATION mới dùng lịch hoạt động.
         */
        if ("ORGANIZATION".equalsIgnoreCase(
                profile.getProviderType())) {

            dto.setCurrentOpen(
                    providerWorkingHourService
                            .isCurrentlyOpen(
                                    profile.getUserId())
            );

        } else {

            /*
             * Provider cá nhân không sử dụng
             * lịch hoạt động theo tuần.
             *
             * ServiceCard sẽ tiếp tục dùng isOpen.
             */
            dto.setCurrentOpen(null);
        }

        return dto;
    }

    // =========================================================
    // MAP INFO 
    // =========================================================

    @GetMapping("/api/providers/internal/map-info")
    public ResponseEntity<List<ProviderMapInfoDTO>> getProviderMapInfo(
            @RequestParam List<Long> profileIds) {

        if (profileIds == null
                || profileIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        return ResponseEntity.ok(
                providerProfileRepository
                        .findMapInfoByProfileIds(profileIds));
    }
}