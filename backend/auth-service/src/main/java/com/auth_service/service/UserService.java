package com.auth_service.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.auth_service.dto.ProfileResponseDTO;
import com.auth_service.dto.UpdateProfileRequestDTO;
import com.auth_service.dto.UserInfoResponseDTO;
import com.auth_service.dto.UserResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.dto.UpdateUserInfoRequestDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserService {
    private final AuthUserRepository authUserRepository;

    public List<UserResponseDTO> getAllUsers() {
        List<AuthUser> users = authUserRepository.findAll();
        List<UserResponseDTO> listUserResponse = new ArrayList<>();

        for (AuthUser user : users) {
            UserResponseDTO userResponseDTO = UserResponseDTO.builder()
                    .authId(user.getAuthId())
                    .fullName(user.getFullName())
                    .email(user.getEmail())
                    .phone(user.getPhone())
                    .avatarUrl(user.getAvatarUrl())
                    .role(user.getRole() != null ? user.getRole().getName() : null)
                    .status(user.getStatus())
                    .createdAt(user.getCreatedAt())
                    .build();

            listUserResponse.add(userResponseDTO);
        }

        return listUserResponse;
    }

    /*
     * Lấy profile của user đang đăng nhập
     * Trả ProfileResponseDTO có đủ phone, gender, dateOfBirth
     */
    public ProfileResponseDTO getProfile(String email) {
        AuthUser user = authUserRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy user: " + email));
        return toProfileDTO(user);
    }

    /*
     * Cập nhật profile
     *
     * Tài khoản Google (passwordHash rỗng):
     * → không cho sửa fullName, email, avatarUrl
     * → chỉ cho sửa phone, gender, dateOfBirth
     *
     * Tài khoản LOCAL:
     * → cho sửa tất cả
     * → kiểm tra email/phone không trùng user khác
     *
     * Field null → không cập nhật, giữ nguyên giá trị cũ
     */
    public ProfileResponseDTO updateProfile(String email,
            UpdateProfileRequestDTO request) {

        AuthUser user = authUserRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy user: " + email));

        boolean isGoogleAccount = user.getPasswordHash() == null
                || user.getPasswordHash().isEmpty();

        if (isGoogleAccount
                && (request.getFullName() != null
                        || request.getEmail() != null
                        || request.getAvatarUrl() != null)) {
            throw new RuntimeException(
                    "Tài khoản Google không thể thay đổi"
                            + " tên, email và ảnh đại diện.");
        }

        if (request.getEmail() != null
                && !request.getEmail().equals(user.getEmail())) {
            if (authUserRepository.existsByEmailAndAuthIdNot(
                    request.getEmail(), user.getAuthId())) {
                throw new RuntimeException(
                        "Email đã được sử dụng bởi tài khoản khác.");
            }
        }

        if (request.getPhone() != null
                && !request.getPhone().equals(user.getPhone())) {
            if (authUserRepository.existsByPhoneAndAuthIdNot(
                    request.getPhone(), user.getAuthId())) {
                throw new RuntimeException(
                        "Số điện thoại đã được sử dụng bởi tài khoản khác.");
            }
        }

        if (request.getFullName() != null)
            user.setFullName(request.getFullName());
        if (request.getEmail() != null)
            user.setEmail(request.getEmail());
        if (request.getPhone() != null)
            user.setPhone(request.getPhone());
        if (request.getDateOfBirth() != null)
            user.setDateOfBirth(request.getDateOfBirth());
        if (request.getGender() != null)
            user.setGender(request.getGender());
        if (request.getAvatarUrl() != null)
            user.setAvatarUrl(request.getAvatarUrl());

        user.setUpdatedAt(LocalDateTime.now());
        AuthUser saved = authUserRepository.save(user);
        return toProfileDTO(saved);
    }

    public UserInfoResponseDTO getUserInfoById(Long authId) {

        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy người dùng"));

        return UserInfoResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .build();
    }

    public UserInfoResponseDTO updateUserInfoById(
            Long authId,
            UpdateUserInfoRequestDTO request
    ) {
        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy người dùng"));

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName());
        }

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            if (!request.getEmail().equals(user.getEmail())) {
                if (authUserRepository.existsByEmailAndAuthIdNot(
                        request.getEmail(),
                        user.getAuthId())) {
                    throw new RuntimeException(
                            "Email đã được sử dụng bởi tài khoản khác.");
                }
            }

            user.setEmail(request.getEmail());
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            if (!request.getPhone().equals(user.getPhone())) {
                if (authUserRepository.existsByPhoneAndAuthIdNot(
                        request.getPhone(),
                        user.getAuthId())) {
                    throw new RuntimeException(
                            "Số điện thoại đã được sử dụng bởi tài khoản khác.");
                }
            }

            user.setPhone(request.getPhone());
        }

        if (request.getDateOfBirth() != null) {
            user.setDateOfBirth(request.getDateOfBirth());
        }

        if (request.getGender() != null && !request.getGender().isBlank()) {
            user.setGender(request.getGender());
        }

        user.setUpdatedAt(LocalDateTime.now());

        AuthUser saved = authUserRepository.save(user);

        return UserInfoResponseDTO.builder()
                .authId(saved.getAuthId())
                .fullName(saved.getFullName())
                .email(saved.getEmail())
                .phone(saved.getPhone())
                .dateOfBirth(saved.getDateOfBirth())
                .gender(saved.getGender())
                .build();
    }

    /*
     * Dùng chung cho getProfile và updateProfile
     */
    private ProfileResponseDTO toProfileDTO(AuthUser user) {
        return ProfileResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .gender(user.getGender())
                .dateOfBirth(user.getDateOfBirth())
                .avatarUrl(user.getAvatarUrl())
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
