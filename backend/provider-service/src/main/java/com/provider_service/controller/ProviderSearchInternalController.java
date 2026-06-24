package com.provider_service.controller;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.ProviderMapInfoDTO;
import com.provider_service.dto.ProviderSearchItemDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderAddressRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class ProviderSearchInternalController {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderAddressRepository providerAddressRepository;

    @GetMapping("/api/providers/internal/search")
    public List<ProviderSearchItemDTO> searchProviders(
            @RequestParam(required = false) String keyword) {
        String searchKeyword = keyword == null ? "" : keyword.trim();

        if (searchKeyword.isBlank()) {
            return List.of();
        }

        return providerProfileRepository
                .searchActiveProvidersByKeyword(searchKeyword, PageRequest.of(0, 12))
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @GetMapping("/api/providers/internal/by-ids")
    public List<ProviderSearchItemDTO> getProvidersByIds(
            @RequestParam List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }

        return providerAddressRepository.findProviderSearchItemsByIds(ids);
    }

    private ProviderSearchItemDTO toDTO(ProviderProfile profile) {
        return ProviderSearchItemDTO.builder()
                .profileId(profile.getProfileId())
                .userId(profile.getUserId())
                .serviceCategoryId(profile.getServiceCategoryId())
                .shopName(profile.getShopName())
                .description(profile.getDescription())
                .avatarUrl(profile.getAvatarUrl())
                .coverUrl(profile.getCoverUrl())
                .phone(profile.getPhone())
                .isOpen(profile.getIsOpen())
                .ratingAvg(profile.getRatingAvg())
                .ratingCount(profile.getRatingCount())
                .build();
    }

    @GetMapping("/api/providers/internal/search/by-location")
    public List<ProviderSearchItemDTO> searchProvidersByLocation(
            @RequestParam(value = "provinceCode", required = false) String provinceCode,
            @RequestParam(value = "communeCode", required = false) String communeCode) {
        String province = provinceCode == null ? "" : provinceCode.trim();
        String commune = communeCode == null ? "" : communeCode.trim();

        if (province.isBlank() && commune.isBlank()) {
            return List.of();
        }

        return providerAddressRepository.searchProvidersByLocation(
                province,
                commune);
    }

    @GetMapping("/api/providers/internal/map-info")
    public ResponseEntity<List<ProviderMapInfoDTO>> getProviderMapInfo(
            @RequestParam List<Long> profileIds) {
        if (profileIds == null || profileIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        return ResponseEntity.ok(
                providerProfileRepository.findMapInfoByProfileIds(profileIds));
    }

}
