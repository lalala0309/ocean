
package com.provider_service.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.util.StringUtils;
import java.time.Duration;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.client.AreaClient;
import com.provider_service.dto.CommuneResponse;
import com.provider_service.dto.ProvinceResponse;
import com.provider_service.dto.ProviderServiceAreaItemDTO;
import com.provider_service.dto.ProviderServiceAreaResponseDTO;
import com.provider_service.dto.UpdateProviderServiceAreasRequestDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.entity.ProviderServiceArea;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.repository.ProviderServiceAreaRepository;

import feign.FeignException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderServiceAreaService {

    private final ProviderServiceAreaRepository areaRepository;
    private final ProviderProfileRepository profileRepository;
    private final AreaClient areaClient;

         // Cache thông tin hành chính.
        // Không cache danh sách nhà cung cấp.
        private final Cache<String, ProvinceResponse>
                provinceLookupCache = Caffeine.newBuilder()
                        .maximumSize(100)
                        .expireAfterWrite(Duration.ofHours(24))
                        .build();

        private final Cache<String, CommuneResponse>
                communeLookupCache = Caffeine.newBuilder()
                        .maximumSize(5000)
                        .expireAfterWrite(Duration.ofHours(24))
                        .build();

    @Transactional(readOnly = true)
    public List<ProviderServiceAreaResponseDTO> getMyAreas(
            Long userId) {

        ProviderProfile profile = getOwnedProvider(userId);

        Map<String, ProvinceResponse> provinceCache = new HashMap<>();
        Map<String, CommuneResponse> communeCache = new HashMap<>();

        return areaRepository
                .findByProvider_ProfileIdOrderByProvinceCodeAscCommuneCodeAsc(
                        profile.getProfileId())
                .stream()
                .filter(a -> Boolean.TRUE.equals(a.getIsActive()))
                .map(a -> toResponse(a, provinceCache, communeCache))
                .toList();
    }


        /**
         * Danh sách khu vực phục vụ công khai theo profileId.
         * Chỉ trả các khu vực đang hoạt động.
         */
        @Transactional(readOnly = true)
        public List<ProviderServiceAreaResponseDTO> getPublicAreas(
                Long providerId) {

        if (providerId == null || providerId <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mã nhà cung cấp không hợp lệ.");
        }

        ProviderProfile provider = profileRepository
                .findById(providerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy nhà cung cấp."));

        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
                return List.of();
        }

        Map<String, ProvinceResponse> provinceCache = new HashMap<>();
        Map<String, CommuneResponse> communeCache = new HashMap<>();

        return areaRepository
                .findByProvider_ProfileIdOrderByProvinceCodeAscCommuneCodeAsc(
                        providerId)
                .stream()
                .filter(area ->
                        Boolean.TRUE.equals(area.getIsActive()))
                .map(area -> toResponse(area, provinceCache, communeCache))
                .toList();
        }


    @Transactional
    public List<ProviderServiceAreaResponseDTO> updateMyAreas(
            Long userId,
            UpdateProviderServiceAreasRequestDTO request) {

        ProviderProfile profile = getOwnedProvider(userId);

        if (!"ACTIVE".equalsIgnoreCase(profile.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Nhà cung cấp không được phép cập nhật khu vực");
        }

        if (request == null
                || request.getAreas() == null
                || request.getAreas().isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng chọn ít nhất một phường/xã phục vụ");
        }

        // Xác thực tất cả khu vực trước khi thay đổi dữ liệu.
        Set<String> selected = new HashSet<>();
        List<ProviderServiceAreaItemDTO> validated =
                new ArrayList<>();

        for (ProviderServiceAreaItemDTO item : request.getAreas()) {

            if (item == null
                    || item.getProvinceCode() == null
                    || item.getProvinceCode().isBlank()
                    || item.getCommuneCode() == null
                    || item.getCommuneCode().isBlank()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mã tỉnh và phường/xã không được để trống");
            }

            String provinceCode = item.getProvinceCode().trim();
            String communeCode = item.getCommuneCode().trim();

            String key = provinceCode + ":" + communeCode;

            if (!selected.add(key)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Danh sách có khu vực bị trùng");
            }

            validateArea(provinceCode, communeCode);

            validated.add(
                    new ProviderServiceAreaItemDTO(
                            provinceCode,
                            communeCode));
        }

        List<ProviderServiceArea> existing =
                areaRepository
                        .findByProvider_ProfileIdOrderByProvinceCodeAscCommuneCodeAsc(
                                profile.getProfileId());

        Map<String, ProviderServiceArea> existingMap =
                new HashMap<>();

        for (ProviderServiceArea area : existing) {
            existingMap.put(
                    area.getProvinceCode() + ":" + area.getCommuneCode(),
                    area);
        }

        LocalDateTime now = LocalDateTime.now();

        // Tắt những khu vực không còn được chọn.
        for (ProviderServiceArea area : existing) {
            String key = area.getProvinceCode()
                    + ":" + area.getCommuneCode();

            if (!selected.contains(key)) {
                area.setIsActive(false);
                area.setUpdatedAt(now);
            }
        }

        // Kích hoạt khu vực cũ hoặc thêm khu vực mới.
        for (ProviderServiceAreaItemDTO item : validated) {

            String key = item.getProvinceCode()
                    + ":" + item.getCommuneCode();

            ProviderServiceArea area = existingMap.get(key);

            if (area != null) {
                area.setIsActive(true);
                area.setUpdatedAt(now);
            } else {
                ProviderServiceArea created =
                        ProviderServiceArea.builder()
                                .provider(profile)
                                .provinceCode(item.getProvinceCode())
                                .communeCode(item.getCommuneCode())
                                .isActive(true)
                                .build();

                existing.add(created);
            }
        }

        areaRepository.saveAll(existing);
        areaRepository.flush();

        profile.setUpdatedAt(now);
        profileRepository.save(profile);

        return getMyAreas(userId);
    }


    /**
     * Tìm danh sách provider đang hoạt động
     * và có đăng ký phục vụ khu vực được chọn.
     *
     * Không lọc theo isOpen.
     * Provider đóng cửa vẫn có thể nhận đặt lịch trước.
     */
        @Transactional(readOnly = true)
        public List<Long> searchProviderIdsByArea(
                String provinceCode,
                String communeCode) {

        String province = StringUtils.hasText(provinceCode)
                ? provinceCode.trim()
                : null;

        String commune = StringUtils.hasText(communeCode)
                ? communeCode.trim()
                : null;

        if (province == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Vui lòng chọn tỉnh/thành phố");
        }

        try {

                // Chỉ gọi Area Service khi chưa có cache.
                ProvinceResponse provinceInfo =
                        provinceLookupCache.get(
                                province,
                                areaClient::getProvince
                        );

                if (provinceInfo == null
                        || !province.equals(provinceInfo.getCode())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Tỉnh/thành phố không hợp lệ");
                }

                if (commune != null) {

                CommuneResponse communeInfo =
                        communeLookupCache.get(
                                commune,
                                areaClient::getCommune
                        );

                if (communeInfo == null
                        || !commune.equals(communeInfo.getCode())
                        || !province.equals(
                                communeInfo.getProvinceCode())) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Phường/xã không thuộc tỉnh/thành phố đã chọn");
                }
                }

        } catch (FeignException.NotFound e) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Tỉnh/thành phố hoặc phường/xã không tồn tại");

        } catch (FeignException e) {

                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Không thể xác thực khu vực với Area-Service");
        }

        // Luôn truy vấn database để lấy khu vực phục vụ mới nhất.
        if (commune == null) {

                return areaRepository
                        .findActiveProviderIdsByProvince(province);
        }

        return areaRepository
                .findActiveProviderIdsByProvinceAndCommune(
                        province,
                        commune
                );
        }


    private ProviderProfile getOwnedProvider(Long userId) {

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập");
        }

        return profileRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Tài khoản không sở hữu hồ sơ nhà cung cấp"));
    }

    private void validateArea(
            String provinceCode,
            String communeCode) {

        try {
            ProvinceResponse province =
                    areaClient.getProvince(provinceCode);

            CommuneResponse commune =
                    areaClient.getCommune(communeCode);

            if (province == null
                    || commune == null
                    || !provinceCode.equals(province.getCode())
                    || !communeCode.equals(commune.getCode())
                    || !provinceCode.equals(commune.getProvinceCode())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Phường/xã không thuộc tỉnh/thành phố đã chọn");
            }

        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tỉnh/thành phố hoặc phường/xã không tồn tại");
        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể xác thực khu vực với Area-Service");
        }
    }

    private ProviderServiceAreaResponseDTO toResponse(
            ProviderServiceArea area) {

        return toResponse(area, new HashMap<>(), new HashMap<>());
    }

    private ProviderServiceAreaResponseDTO toResponse(
            ProviderServiceArea area,
            Map<String, ProvinceResponse> provinceCache,
            Map<String, CommuneResponse> communeCache) {

        String provinceName;
        String communeName;

        try {
            ProvinceResponse province =
                    provinceCache.computeIfAbsent(
                            area.getProvinceCode(),
                            areaClient::getProvince);

            CommuneResponse commune =
                    communeCache.computeIfAbsent(
                            area.getCommuneCode(),
                            areaClient::getCommune);

            if (province == null || commune == null) {
                throw new IllegalStateException(
                        "Không tìm thấy thông tin khu vực");
            }

            provinceName = province.getName();
            communeName = commune.getName();

        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể lấy thông tin từ Area-Service");
        }

        return ProviderServiceAreaResponseDTO.builder()
                .id(area.getId())
                .providerId(area.getProvider().getProfileId())
                .provinceCode(area.getProvinceCode())
                .provinceName(provinceName)
                .communeCode(area.getCommuneCode())
                .communeName(communeName)
                .isActive(area.getIsActive())
                .build();
    }
}
