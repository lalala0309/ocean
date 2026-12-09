package com.provider_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Map;
import java.util.stream.Collectors;
import java.time.Duration;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

import com.provider_service.dto.ProvinceResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.provider_service.client.AreaClient;
import com.provider_service.client.AuthClient;
import com.provider_service.client.ServiceCategoryClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.CommuneResponse;
import com.provider_service.dto.ProviderProfileResponseDTO;
import com.provider_service.dto.ServiceCategoryResponseDTO;
import com.provider_service.dto.UpdateProviderProfileRequestDTO;
import com.provider_service.entity.ProviderAddress;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderAddressRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderProfileService {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderAddressRepository providerAddressRepository;
    private final AuthClient authClient;
    private final AreaClient areaClient;
    private final ServiceCategoryClient serviceCategoryClient;
    private final AuthUserBatchLoader authUserBatchLoader;
    
    private final Cache<Long, ServiceCategoryResponseDTO>
        categoryLookupCache = Caffeine.newBuilder()
                .maximumSize(500)
                .expireAfterWrite(Duration.ofMinutes(5))
                .build();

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
    @Value("${app.upload.provider-avatar-dir}")
    private String providerAvatarDir;

    @Value("${app.upload.provider-cover-dir}")
    private String providerCoverDir;

    public ProviderProfileResponseDTO getProfileByUserId(Long userId) {
        ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        AuthUserInfoDTO owner = authClient.getUserInfoById(userId);

        return toResponseDTO(profile, owner);
    }

    public ProviderProfileResponseDTO getPublicProfileByProfileId(Long profileId) {
        ProviderProfile profile = providerProfileRepository.findById(profileId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cửa hàng"));

        AuthUserInfoDTO owner = authClient.getUserInfoById(profile.getUserId());

        return toResponseDTO(profile, owner);
    }

    @Transactional
    public ProviderProfileResponseDTO updateProfile(
            Long userId,
            UpdateProviderProfileRequestDTO request) {

        ProviderProfile profile = providerProfileRepository
                .findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Provider not found"));

        profile.setShopName(request.getShopName());
        profile.setDescription(request.getDescription());
        profile.setPhone(request.getShopPhone());
        profile.setUpdatedAt(LocalDateTime.now());

        providerProfileRepository.save(profile);

        ProviderAddress address = providerAddressRepository
                .findByProvider_ProfileIdAndIsPrimaryTrue(
                        profile.getProfileId())
                .orElse(null);

        if (address == null) {

            address = ProviderAddress.builder()
                    .provider(profile)
                    .isPrimary(true)
                    .locationType("SHOP")
                    .build();
        }

        address.setAddressText(request.getAddressDetail());
        address.setProvinceCode(request.getProvinceCode());
        address.setCommuneCode(request.getCommuneCode());
        if (StringUtils.hasText(request.getProvinceCode())) {
            areaClient.getProvince(request.getProvinceCode());
        }

        if (StringUtils.hasText(request.getCommuneCode())) {

            CommuneResponse commune = areaClient.getCommune(request.getCommuneCode());

            if (!commune.getProvinceCode()
                    .equals(request.getProvinceCode())) {

                throw new RuntimeException(
                        "Phường/Xã không thuộc tỉnh đã chọn");
            }
        }
        providerAddressRepository.save(address);

        return getProfileByUserId(userId);
    }

    @Transactional
    public ProviderProfileResponseDTO uploadAvatar(Long userId, MultipartFile file) {
        try {
            ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

            validateImageFile(file, "Vui lòng chọn ảnh đại diện.");

            String extension = getFileExtension(file.getOriginalFilename());

            String fileName = "provider_"
                    + profile.getProfileId()
                    + "_avatar_"
                    + System.currentTimeMillis()
                    + extension;

            Path uploadPath = Paths.get(providerAvatarDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);

            Files.copy(
                    file.getInputStream(),
                    filePath,
                    StandardCopyOption.REPLACE_EXISTING);

            String avatarUrl = "/uploads/providers/avatars/" + fileName;

            profile.setAvatarUrl(avatarUrl);
            profile.setUpdatedAt(LocalDateTime.now());

            ProviderProfile savedProfile = providerProfileRepository.save(profile);

            AuthUserInfoDTO owner = authClient.getUserInfoById(userId);

            return toResponseDTO(savedProfile, owner);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh đại diện.");
        }
    }

    @Transactional
    public ProviderProfileResponseDTO uploadCover(Long userId, MultipartFile file) {
        try {
            ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

            validateImageFile(file, "Vui lòng chọn ảnh bìa.");

            String extension = getFileExtension(file.getOriginalFilename());

            String fileName = "provider_"
                    + profile.getProfileId()
                    + "_cover_"
                    + System.currentTimeMillis()
                    + extension;

            Path uploadPath = Paths.get(providerCoverDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);

            Files.copy(
                    file.getInputStream(),
                    filePath,
                    StandardCopyOption.REPLACE_EXISTING);

            String coverUrl = "/uploads/providers/covers/" + fileName;

            profile.setCoverUrl(coverUrl);
            profile.setUpdatedAt(LocalDateTime.now());

            ProviderProfile savedProfile = providerProfileRepository.save(profile);

            AuthUserInfoDTO owner = authClient.getUserInfoById(userId);

            return toResponseDTO(savedProfile, owner);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh bìa.");
        }
    }

    public List<ProviderProfileResponseDTO> getProvidersByServiceCategory(Long categoryId) {
        List<ProviderProfile> profiles = providerProfileRepository
                .findByServiceCategoryIdAndStatus(categoryId, "ACTIVE");

        Map<Long, AuthUserInfoDTO> owners = authUserBatchLoader.loadByIds(
                profiles.stream()
                        .map(ProviderProfile::getUserId)
                        .toList());

        return profiles.stream()
                .filter(profile -> owners.containsKey(profile.getUserId()))
                .map(profile -> toResponseDTO(profile, owners.get(profile.getUserId())))
                .toList();
    }
    public Long countProvidersByServiceCategory(Long categoryId) {
        return providerProfileRepository.countByServiceCategoryIdAndStatus(
                categoryId,
                "ACTIVE");
    }

    public Map<Long, Long> countProvidersByServiceCategories(List<Long> categoryIds) {
        if (categoryIds == null || categoryIds.isEmpty()) {
            return Map.of();
        }

        return providerProfileRepository
                .countActiveByServiceCategoryIds(categoryIds)
                .stream()
                .collect(Collectors.toMap(
                        row -> ((Number) row[0]).longValue(),
                        row -> ((Number) row[1]).longValue()));
    }

    @Transactional
    public void updateProviderStatus(Long userId, String status) {

        ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        profile.setStatus(status);
        profile.setUpdatedAt(LocalDateTime.now());

        providerProfileRepository.save(profile);
    }

    private void validateImageFile(MultipartFile file, String emptyMessage) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException(emptyMessage);
        }

        String contentType = file.getContentType();

        if (contentType == null || !contentType.startsWith("image/")) {
            throw new RuntimeException("File upload phải là hình ảnh.");
        }
    }

    private String getFileExtension(String originalFilename) {
        String extension = ".jpg";

        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }

        return extension;
    }

    private ProviderProfileResponseDTO toResponseDTO(
            ProviderProfile profile,
            AuthUserInfoDTO owner) {

        ProviderAddress address = providerAddressRepository
                .findByProvider_ProfileIdAndIsPrimaryTrue(profile.getProfileId())
                .orElse(null);

        return toResponseDTO(profile, owner, address);
    }

    // PERFORMANCE OPTIMIZATION: nhận địa chỉ đã tải sẵn để dùng khi xử lý theo lô
    private ProviderProfileResponseDTO toResponseDTO(
            ProviderProfile profile,
            AuthUserInfoDTO owner,
            ProviderAddress address) {

        String serviceCategoryName = "Chưa có danh mục";

        if (profile.getServiceCategoryId() != null) {
            try {
                ServiceCategoryResponseDTO category =
                        categoryLookupCache.get(
                                profile.getServiceCategoryId(),
                                serviceCategoryClient::getCategoryById
                        );

                if (category != null && category.getName() != null) {
                    serviceCategoryName = category.getName();
                }
            } catch (Exception e) {
                serviceCategoryName = "Không xác định";
            }
        }

        String addressDetail = null;
        String provinceCode = null;
        String communeCode = null;
        String fullAddress = null;

        if (address != null) {

            addressDetail = address.getAddressText();
            provinceCode = address.getProvinceCode();
            communeCode = address.getCommuneCode();

            String provinceName = "";
            String communeName = "";

            try {
                if (StringUtils.hasText(provinceCode)) {

                ProvinceResponse province =
                        provinceLookupCache.get(
                                provinceCode,
                                areaClient::getProvince
                        );

                if (province != null) {
                        provinceName = province.getName();
                }
                }

                if (StringUtils.hasText(communeCode)) {

                CommuneResponse commune =
                        communeLookupCache.get(
                                communeCode,
                                areaClient::getCommune
                        );

                if (commune != null) {
                        communeName = commune.getName();
                }
                }

            } catch (Exception ignored) {
            }

            fullAddress = String.join(
                    ", ",
                    java.util.stream.Stream.of(
                            addressDetail,
                            communeName,
                            provinceName)
                            .filter(StringUtils::hasText)
                            .toList());
        }

        return ProviderProfileResponseDTO.builder()
                .profileId(profile.getProfileId())
                .userId(profile.getUserId())

                .providerType(profile.getProviderType())
                .shopName(profile.getShopName())
                .description(profile.getDescription())
                .avatarUrl(profile.getAvatarUrl())
                .coverUrl(profile.getCoverUrl())
                .shopPhone(profile.getPhone())

                .serviceCategoryId(profile.getServiceCategoryId())
                .serviceCategoryName(serviceCategoryName)

                .status(profile.getStatus())
                .accountStatus(owner.getStatus())
                .isOpen(profile.getIsOpen())
                .ratingAvg(profile.getRatingAvg())
                .ratingCount(profile.getRatingCount())
                .bookingCount(profile.getBookingCount())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())

                .ownerFullName(owner.getFullName())
                .ownerEmail(owner.getEmail())
                .ownerPhone(owner.getPhone())
                .ownerDateOfBirth(owner.getDateOfBirth())
                .ownerGender(owner.getGender())

                .addressDetail(addressDetail)
                .provinceCode(provinceCode)
                .communeCode(communeCode)
                .fullAddress(fullAddress)
                .experienceYears(profile.getExperienceYears())
                .experienceDescription(profile.getExperienceDescription())

                .build();
    }

    @Value("${internal.service-key}")
    private String internalServiceKey;

    /** Nhà cung cấp theo loại hình, phân trang ở server. */
    public Map<String, Object> getProvidersByServiceCategoryPage(
            Long categoryId,
            String type,
            String keyword,
            int page,
            int size) {

        String typeFilter = "ORGANIZATION".equalsIgnoreCase(type)
                ? "ORGANIZATION"
                : "INDIVIDUAL".equalsIgnoreCase(type) ? "INDIVIDUAL" : null;

        String keywordFilter = keyword == null || keyword.isBlank()
                ? null
                : keyword.trim();

        // -1 để câu IN không bị rỗng
        List<Long> ownerIds = List.of(-1L);

        if (keywordFilter != null) {
            List<Long> found = authClient.findUserIdsByName(keywordFilter, internalServiceKey);

            if (found != null && !found.isEmpty()) {
                ownerIds = found;
            }
        }

        var result = providerProfileRepository.searchActiveByCategory(
                categoryId,
                typeFilter,
                keywordFilter,
                ownerIds,
                org.springframework.data.domain.PageRequest.of(
                        Math.max(page, 0),
                        Math.min(Math.max(size, 1), 50),
                        org.springframework.data.domain.Sort.by("profileId")));

        List<ProviderProfile> profiles = result.getContent();

        // Gọi auth 1 lần cho cả trang, thay vì mỗi nhà cung cấp 1 lần
        Map<Long, AuthUserInfoDTO> owners = profiles.isEmpty()
                ? Map.of()
                : authClient
                        .getUsersByIds(
                                profiles.stream()
                                        .map(ProviderProfile::getUserId)
                                        .distinct()
                                        .toList(),
                                internalServiceKey)
                        .stream()
                        .collect(Collectors.toMap(
                                AuthUserInfoDTO::getAuthId,
                                owner -> owner));

        Map<Long, ProviderAddress> addresses = profiles.isEmpty()
                ? Map.of()
                : providerAddressRepository
                        .findPrimaryAddressesByProfileIds(
                                profiles.stream()
                                        .map(ProviderProfile::getProfileId)
                                        .toList())
                        .stream()
                        .collect(Collectors.toMap(
                                address -> address.getProvider().getProfileId(),
                                address -> address,
                                (first, second) -> first));

        List<ProviderProfileResponseDTO> content = profiles.stream()
                .filter(profile -> owners.containsKey(profile.getUserId()))
                .map(profile -> toResponseDTO(
                        profile,
                        owners.get(profile.getUserId()),
                        addresses.get(profile.getProfileId())))
                .toList();

        return Map.of(
                "content", content,
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "totalAll", providerProfileRepository
                        .countByServiceCategoryIdAndStatus(categoryId, "ACTIVE"));
    }

    public List<ProviderProfileResponseDTO> getProvidersByIds(List<Long> ids) {

        List<ProviderProfile> profiles = providerProfileRepository
                .findByProfileIdInAndStatusNot(ids, "BANNED");

        // PERFORMANCE OPTIMIZATION - BATCH QUERY: 1 query địa chỉ cho cả danh sách
        Map<Long, ProviderAddress> addressByProvider = profiles.isEmpty()
                ? Map.of()
                : providerAddressRepository
                        .findPrimaryAddressesByProfileIds(
                                profiles.stream()
                                        .map(ProviderProfile::getProfileId)
                                        .toList())
                        .stream()
                        .collect(Collectors.toMap(
                                address -> address.getProvider().getProfileId(),
                                address -> address,
                                (first, second) -> first));

        Map<Long, AuthUserInfoDTO> owners = authUserBatchLoader.loadByIds(
                profiles.stream()
                        .map(ProviderProfile::getUserId)
                        .toList());

        return profiles.stream()
                .map(profile -> {
                    AuthUserInfoDTO owner = owners.get(profile.getUserId());

                    if (owner == null || "BANNED".equals(owner.getStatus())) {
                        return null;
                    }

                    return toResponseDTO(
                            profile,
                            owner,
                            addressByProvider.get(profile.getProfileId()));
                })
                .filter(Objects::nonNull)
                .toList();
    }

    @Transactional
    public ProviderProfileResponseDTO updateAvailability(
            Long userId,
            UpdateProviderProfileRequestDTO request
    ) {

        if (request == null || request.getIsOpen() == null) {
            throw new IllegalArgumentException(
                    "Trạng thái hoạt động không được để trống"
            );
        }

        ProviderProfile profile =
                providerProfileRepository
                        .findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Không tìm thấy hồ sơ nhà cung cấp"
                                )
                        );

        if (!"ACTIVE".equalsIgnoreCase(profile.getStatus())) {
            throw new IllegalStateException(
                    "Nhà cung cấp hiện không ở trạng thái hoạt động"
            );
        }

        profile.setIsOpen(request.getIsOpen());
        profile.setUpdatedAt(LocalDateTime.now());

        providerProfileRepository.save(profile);

        return getProfileByUserId(userId);
    }
}
