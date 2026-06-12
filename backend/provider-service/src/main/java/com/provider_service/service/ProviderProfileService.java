package com.provider_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.provider_service.client.AuthClient;
import com.provider_service.client.ServiceCategoryClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.ProviderProfileResponseDTO;
import com.provider_service.dto.ServiceCategoryResponseDTO;
import com.provider_service.dto.UpdateProviderProfileRequestDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderProfileService {

    private final ProviderProfileRepository providerProfileRepository;
    private final AuthClient authClient;
    private final ServiceCategoryClient serviceCategoryClient;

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

        ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        if (request.getShopName() != null && !request.getShopName().isBlank()) {
            profile.setShopName(request.getShopName());
        }

        if (request.getDescription() != null) {
            profile.setDescription(request.getDescription());
        }

        if (request.getShopPhone() != null && !request.getShopPhone().isBlank()) {
            profile.setPhone(request.getShopPhone());
        }

        if (request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()) {
            profile.setAvatarUrl(request.getAvatarUrl());
        }

        if (request.getCoverUrl() != null && !request.getCoverUrl().isBlank()) {
            profile.setCoverUrl(request.getCoverUrl());
        }

        profile.setUpdatedAt(LocalDateTime.now());

        ProviderProfile savedProfile = providerProfileRepository.save(profile);

        AuthUserInfoDTO owner = authClient.getUserInfoById(userId);

        return toResponseDTO(savedProfile, owner);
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
        return providerProfileRepository
                .findByServiceCategoryIdAndStatus(categoryId, "ACTIVE")
                .stream()
                .map(profile -> {
                    AuthUserInfoDTO owner = authClient.getUserInfoById(profile.getUserId());
                    return toResponseDTO(profile, owner);
                })
                .toList();
    }

    public Long countProvidersByServiceCategory(Long categoryId) {
        return providerProfileRepository.countByServiceCategoryIdAndStatus(
                categoryId,
                "ACTIVE");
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

        String serviceCategoryName = "Chưa có danh mục";

        if (profile.getServiceCategoryId() != null) {
            try {
                ServiceCategoryResponseDTO category = serviceCategoryClient
                        .getCategoryById(profile.getServiceCategoryId());

                if (category != null && category.getName() != null) {
                    serviceCategoryName = category.getName();
                }
            } catch (Exception e) {
                serviceCategoryName = "Không xác định";
            }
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
                .isOpen(profile.getIsOpen())
                .ratingAvg(profile.getRatingAvg())
                .ratingCount(profile.getRatingCount())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())

                .ownerFullName(owner.getFullName())
                .ownerEmail(owner.getEmail())
                .ownerPhone(owner.getPhone())
                .ownerDateOfBirth(owner.getDateOfBirth())
                .ownerGender(owner.getGender())

                .build();
    }

    public List<ProviderProfileResponseDTO> getProvidersByIds(List<Long> ids) {

        System.out.println("SEARCH IDS = " + ids);

        List<ProviderProfileResponseDTO> result = providerProfileRepository.findByProfileIdIn(ids)
                .stream()
                .map(profile -> {
                    AuthUserInfoDTO owner = authClient.getUserInfoById(profile.getUserId());

                    return toResponseDTO(profile, owner);
                })
                .toList();

        System.out.println("FOUND PROVIDERS = " + result.size());

        return result;
    }
}
