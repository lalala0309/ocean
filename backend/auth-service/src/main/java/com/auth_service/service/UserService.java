package com.auth_service.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.auth_service.dto.ChangePasswordRequestDTO;
import com.auth_service.dto.ProfileResponseDTO;
import com.auth_service.dto.RefundAccountResponse;
import com.auth_service.dto.UpdateProfileRequestDTO;
import com.auth_service.dto.UpdateRefundAccountRequest;
import com.auth_service.dto.UpdateUserInfoRequestDTO;
import com.auth_service.dto.UserInfoResponseDTO;
import com.auth_service.dto.UserResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserService {
    // Repository và cấu hình thư mục lưu ảnh.
    private final AuthUserRepository authUserRepository;

    @Value("${app.upload.customer-avatar-dir}")
    private String customerAvatarDir;

    @Value("${app.upload.customer-cover-dir}")
    private String customerCoverDir;

    @Value("${app.upload.employee-cover-dir:uploads/employees/covers}")
    private String employeeCoverDir;

    @Value("${app.upload.employee-avatar-dir:uploads/employees/avatars}")
    private String employeeAvatarDir;

    private final PasswordEncoder passwordEncoder;

    // Giữ API danh sách cũ, lấy Role trong cùng truy vấn.
    @Transactional(readOnly = true)
    public List<UserResponseDTO> getAllUsers() {
        List<AuthUser> users = authUserRepository.findAllUsersWithRole();
        List<UserResponseDTO> listUserResponse = new ArrayList<>(users.size());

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
    @Transactional(readOnly = true)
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
                        || request.getEmail() != null)) {
            throw new RuntimeException(
                    "Tài khoản Google không thể thay đổi tên và email.");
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

        user.setUpdatedAt(LocalDateTime.now());
        AuthUser saved = authUserRepository.save(user);
        return toProfileDTO(saved);
    }

    public ProfileResponseDTO uploadAvatar(String email, MultipartFile file) {
        try {
            AuthUser user = authUserRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException(
                            "Không tìm thấy user: " + email));

            if (file == null || file.isEmpty()) {
                throw new RuntimeException("Vui lòng chọn ảnh đại diện.");
            }

            String contentType = file.getContentType();

            if (contentType == null || !contentType.startsWith("image/")) {
                throw new RuntimeException("File upload phải là hình ảnh.");
            }

            String originalFilename = file.getOriginalFilename();
            String extension = ".jpg";

            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(
                        originalFilename.lastIndexOf("."));
            }

            String fileName = "customer_"
                    + user.getAuthId()
                    + "_avatar_"
                    + System.currentTimeMillis()
                    + extension;

            Path uploadPath = Paths.get(customerAvatarDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);

            // Đóng stream ngay sau khi sao chép ảnh.
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, filePath, StandardCopyOption.REPLACE_EXISTING);
            }

            String avatarUrl = "/uploads/customers/avatars/" + fileName;

            user.setAvatarUrl(avatarUrl);
            user.setUpdatedAt(LocalDateTime.now());

            AuthUser saved = authUserRepository.save(user);

            return toProfileDTO(saved);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh đại diện.");
        }
    }

    public ProfileResponseDTO uploadCover(String email, MultipartFile file) {
        try {
            AuthUser user = authUserRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException(
                            "Không tìm thấy user: " + email));

            if (file == null || file.isEmpty()) {
                throw new RuntimeException("Vui lòng chọn ảnh bìa.");
            }

            String contentType = file.getContentType();

            if (contentType == null || !contentType.startsWith("image/")) {
                throw new RuntimeException("File upload phải là hình ảnh.");
            }

            String originalFilename = file.getOriginalFilename();
            String extension = ".jpg";

            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(
                        originalFilename.lastIndexOf("."));
            }

            String fileName = "customer_"
                    + user.getAuthId()
                    + "_cover_"
                    + System.currentTimeMillis()
                    + extension;

            Path uploadPath = Paths.get(customerCoverDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);

            // Đóng stream ngay sau khi sao chép ảnh.
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, filePath, StandardCopyOption.REPLACE_EXISTING);
            }

            String coverUrl = "/uploads/customers/covers/" + fileName;

            user.setCoverUrl(coverUrl);
            user.setUpdatedAt(LocalDateTime.now());

            AuthUser saved = authUserRepository.save(user);

            return toProfileDTO(saved);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh bìa.");
        }
    }

    public UserInfoResponseDTO getUserInfoById(Long authId) {

        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy người dùng"));

        LocalDateTime now = LocalDateTime.now();

        if ("SUSPENDED".equalsIgnoreCase(user.getStatus())
                && user.getSuspendedUntil() != null
                && !user.getSuspendedUntil().isAfter(now)) {

            user.setStatus("ACTIVE");
            user.setSuspendedUntil(null);
            user.setBanReason(null);
            user.setUpdatedAt(now);

            user = authUserRepository.save(user);
        }

        return UserInfoResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .coverUrl(user.getCoverUrl())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .status(user.getStatus())
                .build();
    }

    public UserInfoResponseDTO updateUserInfoById(
            Long authId,
            UpdateUserInfoRequestDTO request) {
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

    public UserInfoResponseDTO uploadInternalUserCover(Long authId, MultipartFile file) {
        try {
            AuthUser user = authUserRepository.findById(authId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

            if (file == null || file.isEmpty()) {
                throw new RuntimeException("Vui lòng chọn ảnh bìa.");
            }

            String contentType = file.getContentType();

            if (contentType == null || !contentType.startsWith("image/")) {
                throw new RuntimeException("File upload phải là hình ảnh.");
            }

            String originalFilename = file.getOriginalFilename();
            String extension = ".jpg";

            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }

            String fileName = "employee_"
                    + user.getAuthId()
                    + "_cover_"
                    + System.currentTimeMillis()
                    + extension;

            Path uploadPath = Paths.get(employeeCoverDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);

            // Đóng stream ngay sau khi sao chép ảnh.
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, filePath, StandardCopyOption.REPLACE_EXISTING);
            }

            String coverUrl = "/uploads/employees/covers/" + fileName;

            user.setCoverUrl(coverUrl);
            user.setUpdatedAt(LocalDateTime.now());

            AuthUser saved = authUserRepository.save(user);

            return UserInfoResponseDTO.builder()
                    .authId(saved.getAuthId())
                    .fullName(saved.getFullName())
                    .email(saved.getEmail())
                    .phone(saved.getPhone())
                    .dateOfBirth(saved.getDateOfBirth())
                    .gender(saved.getGender())
                    .avatarUrl(saved.getAvatarUrl())
                    .coverUrl(saved.getCoverUrl())
                    .status(saved.getStatus())
                    .lastLoginAt(saved.getLastLoginAt())
                    .build();

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh bìa nhân viên.");
        }
    }

    @Transactional
    public UserInfoResponseDTO updateUserStatus(
            Long authId,
            String status) {

        // Khóa bản ghi để tránh cập nhật đồng thời
        AuthUser user = authUserRepository
                .findByIdForUpdate(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy người dùng"));

        // Không được mở lại tài khoản đã xóa
        if ("DELETED".equalsIgnoreCase(user.getStatus())
                || "DELETION_PENDING".equalsIgnoreCase(user.getStatus())
                || user.getDeletedAt() != null) {

            throw new IllegalStateException(
                    "Không thể cập nhật trạng thái tài khoản "
                            + "đang xóa hoặc đã xóa.");
        }

        // Kiểm tra trạng thái được yêu cầu
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException(
                    "Trạng thái tài khoản không hợp lệ.");
        }

        String newStatus = status.trim().toUpperCase(
                java.util.Locale.ROOT);

        // Không được bỏ qua quy trình xóa tài khoản
        if ("DELETED".equals(newStatus)
                || "DELETION_PENDING".equals(newStatus)) {

            throw new IllegalArgumentException(
                    "Không được thay đổi trực tiếp "
                            + "sang trạng thái xóa tài khoản.");
        }

        // Chỉ cho phép các trạng thái quản trị thông thường
            if (!java.util.Set.of(
                "ACTIVE",
                "INACTIVE",
                "SUSPENDED",
                "BANNED").contains(newStatus)) {

            throw new IllegalArgumentException(
                    "Trạng thái tài khoản không được hỗ trợ.");
        }

        user.setStatus(newStatus);
        user.setUpdatedAt(LocalDateTime.now());

        AuthUser saved = authUserRepository.save(user);

        return UserInfoResponseDTO.builder()
                .authId(saved.getAuthId())
                .fullName(saved.getFullName())
                .email(saved.getEmail())
                .phone(saved.getPhone())
                .dateOfBirth(saved.getDateOfBirth())
                .gender(saved.getGender())
                .avatarUrl(saved.getAvatarUrl())
                .coverUrl(saved.getCoverUrl())
                .status(saved.getStatus())
                .lastLoginAt(saved.getLastLoginAt())
                .build();
    }

    // Đổi mk
    public void changeInternalUserPassword(
            Long authId,
            ChangePasswordRequestDTO request) {

        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

        if (request.getCurrentPassword() == null || request.getCurrentPassword().isBlank()) {
            throw new RuntimeException("Vui lòng nhập mật khẩu hiện tại.");
        }

        if (request.getNewPassword() == null || request.getNewPassword().isBlank()) {
            throw new RuntimeException("Vui lòng nhập mật khẩu mới.");
        }

        if (request.getConfirmPassword() == null || request.getConfirmPassword().isBlank()) {
            throw new RuntimeException("Vui lòng xác nhận mật khẩu mới.");
        }

        if (request.getNewPassword().length() < 6) {
            throw new RuntimeException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new RuntimeException("Mật khẩu xác nhận không khớp.");
        }

        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()) {
            throw new RuntimeException("Tài khoản này không hỗ trợ đổi mật khẩu.");
        }

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu hiện tại không đúng.");
        }

        if (passwordEncoder.matches(
                request.getNewPassword(),
                user.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu mới không được trùng mật khẩu cũ.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedAt(java.time.LocalDateTime.now());

        authUserRepository.save(user);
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
                .coverUrl(user.getCoverUrl())
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .reputationScore(
                        user.getReputationScore() == null
                                ? 100
                                : user.getReputationScore())
                .codAllowed(
                        user.getReputationScore() == null
                                || user.getReputationScore() >= 70)
                .bookingBlocked(
                        user.getBookingBlockedUntil() != null
                                && user.getBookingBlockedUntil()
                                        .isAfter(LocalDateTime.now()))
                .bookingBlockedUntil(
                        user.getBookingBlockedUntil())
                .build();
    }

    public UserInfoResponseDTO uploadInternalUserAvatar(Long authId, MultipartFile file) {
        try {
            AuthUser user = authUserRepository.findById(authId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

            if (file == null || file.isEmpty()) {
                throw new RuntimeException("Vui lòng chọn ảnh đại diện.");
            }

            String contentType = file.getContentType();

            if (contentType == null || !contentType.startsWith("image/")) {
                throw new RuntimeException("File upload phải là hình ảnh.");
            }

            String originalFilename = file.getOriginalFilename();
            String extension = ".jpg";

            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(
                        originalFilename.lastIndexOf("."));
            }

            String fileName = "employee_"
                    + user.getAuthId()
                    + "_avatar_"
                    + System.currentTimeMillis()
                    + extension;

            Path uploadPath = Paths.get(employeeAvatarDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);

            // Đóng stream ngay sau khi sao chép ảnh.
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, filePath, StandardCopyOption.REPLACE_EXISTING);
            }

            String avatarUrl = "/uploads/employees/avatars/" + fileName;

            user.setAvatarUrl(avatarUrl);
            user.setUpdatedAt(LocalDateTime.now());

            AuthUser saved = authUserRepository.save(user);

            return UserInfoResponseDTO.builder()
                    .authId(saved.getAuthId())
                    .fullName(saved.getFullName())
                    .email(saved.getEmail())
                    .phone(saved.getPhone())
                    .dateOfBirth(saved.getDateOfBirth())
                    .gender(saved.getGender())
                    .avatarUrl(saved.getAvatarUrl())
                    .coverUrl(saved.getCoverUrl())
                    .build();

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh nhân viên.");
        }
    }

    public void updateRefundAccount(
            Long authId,
            UpdateRefundAccountRequest request) {

        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy người dùng"));

        user.setRefundBankCode(
                request.getBankCode().trim().toUpperCase());

        user.setRefundAccountNumber(
                request.getAccountNumber().trim());

        user.setRefundAccountName(
                request.getAccountName().trim().toUpperCase());

        user.setUpdatedAt(LocalDateTime.now());

        authUserRepository.save(user);
    }

    public RefundAccountResponse getRefundAccount(Long authId) {

        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy người dùng"));

        boolean hasRefundAccount = user.getRefundBankCode() != null
                && !user.getRefundBankCode().isBlank()
                && user.getRefundAccountNumber() != null
                && !user.getRefundAccountNumber().isBlank()
                && user.getRefundAccountName() != null
                && !user.getRefundAccountName().isBlank();

        return RefundAccountResponse.builder()
                .hasRefundAccount(hasRefundAccount)
                .bankCode(user.getRefundBankCode())
                .accountNumber(user.getRefundAccountNumber())
                .accountName(user.getRefundAccountName())
                .build();
    }

    @Transactional
    public void changeMyPassword(
            String email,
            ChangePasswordRequestDTO request) {

        AuthUser user = authUserRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản."));

        if (request == null
                || request.getCurrentPassword() == null
                || request.getCurrentPassword().isBlank()
                || request.getNewPassword() == null
                || request.getNewPassword().isBlank()
                || request.getConfirmPassword() == null
                || request.getConfirmPassword().isBlank()) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập đầy đủ thông tin mật khẩu.");
        }

        if (user.getPasswordHash() == null
                || user.getPasswordHash().isBlank()) {
            throw new IllegalArgumentException(
                    "Tài khoản chưa thiết lập mật khẩu đăng nhập.");
        }

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "Mật khẩu hiện tại không đúng.");
        }

        if (request.getNewPassword().length() < 8) {
            throw new IllegalArgumentException(
                    "Mật khẩu mới phải có ít nhất 8 ký tự.");
        }

        if (!request.getNewPassword()
                .equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException(
                    "Xác nhận mật khẩu mới không khớp.");
        }

        if (passwordEncoder.matches(
                request.getNewPassword(),
                user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "Mật khẩu mới không được trùng mật khẩu hiện tại.");
        }

        user.setPasswordHash(
                passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedAt(LocalDateTime.now());

        authUserRepository.save(user);
    }

}
