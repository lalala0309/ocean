package com.auth_service.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.auth_service.dto.CreateEmployeeRequestDTO;
import com.auth_service.dto.CreateEmployeeResponseDTO;
import com.auth_service.dto.CreateProviderOwnerRequestDTO;
import com.auth_service.dto.CreateProviderOwnerResponseDTO;
import com.auth_service.dto.LoginUserRequestDTO;
import com.auth_service.dto.LoginUserResponseDTO;
import com.auth_service.dto.RegisterRequestDTO;
import com.auth_service.dto.UpdateAccountStatusRequestDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.entity.Role;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.repository.RoleRepository;
import com.auth_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    @Autowired
    private AuthUserRepository authUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private final RoleRepository roleRepository;

    /*
     * Đăng ký tài khoản mới
     */
    public String register(RegisterRequestDTO request) {

        // Kiểm tra email tồn tại chưa
        if (authUserRepository.existsByEmail(request.getEmail())) {
            return "Email already exists";
        }

        // Tạo user mới
        AuthUser user = new AuthUser();
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setFullName(request.getFullName());
        user.setGender(request.getGender());
        user.setDateOfBirth(request.getDateOfBirth());

        // Mã hóa password
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));

        // Trạng thái mặc định
        user.setStatus("ACTIVE");
        user.setEmailVerified(false);
        user.setPhoneVerified(false);

        // Thời gian tạo tài khoản
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());

        // Gán role CUSTOMER
        Role role = new Role();
        role.setRoleId(5L);
        user.setRole(role);

        // Lưu database
        authUserRepository.save(user);
        return "Register success";
    }

    /*
     * Đăng nhập tài khoản
     */
    public LoginUserResponseDTO login(LoginUserRequestDTO request) {

        AuthUser user = authUserRepository
                .findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException( "Email hoặc mật khẩu không chính xác."));

        String status = user.getStatus();


        if ("DELETED".equalsIgnoreCase(status)
                || "DELETION_PENDING".equalsIgnoreCase(status)
                || user.getDeletedAt() != null) {

            throw new RuntimeException("Email hoặc mật khẩu không chính xác.");
        }

        if ("BANNED".equalsIgnoreCase(status)) {
            throw new RuntimeException("Tài khoản của bạn đã bị khóa vĩnh viễn.");
        }

        if ("SUSPENDED".equalsIgnoreCase(status)) {

            LocalDateTime now = LocalDateTime.now();

            // Chưa hết thời gian khóa
            if (user.getSuspendedUntil() != null &&
                    user.getSuspendedUntil().isAfter(now)) {

                DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

                String suspendedTime = user.getSuspendedUntil().format(formatter);

                throw new RuntimeException(
                        "Tài khoản của bạn đang bị tạm khóa.\n"
                                + "\n Vui lòng đăng nhập lại vào: "
                                + suspendedTime);
            }

            // Đã hết thời gian khóa -> tự mở khóa
            user.setStatus("ACTIVE");
            user.setSuspendedUntil(null);
            user.setBanReason(null);
            user.setUpdatedAt(now);

            authUserRepository.save(user);
        }

        boolean isMatch = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash());

        if (!isMatch) {
            throw new RuntimeException("Email hoặc mật khẩu không chính xác.");
        }

        log.info(
                "LOGIN LOCATION authId={}, role={}, latitude={}, longitude={}",
                user.getAuthId(),
                user.getRole().getName(),
                request.getLatitude(),
                request.getLongitude());

        /*
         * Lưu vị trí hiện tại của người dùng khi đăng nhập
         */
        // if (request.getLatitude() != null && request.getLongitude() != null) {
        // GeometryFactory geometryFactory = new GeometryFactory(new PrecisionModel(),
        // 4326);
        // Point point = geometryFactory.createPoint(
        // new Coordinate(
        // request.getLongitude(),
        // request.getLatitude()));
        // point.setSRID(4326);
        // user.setLocation(point);
        // user.setLocationUpdatedAt(LocalDateTime.now());
        // authUserRepository.save(user);
        // }
        if (request.getLatitude() != null
                && request.getLongitude() != null) {

            double latitude = request.getLatitude();
            double longitude = request.getLongitude();

            if (latitude < -90 || latitude > 90) {
                throw new IllegalArgumentException(
                        "Vĩ độ không hợp lệ: " + latitude);
            }

            if (longitude < -180 || longitude > 180) {
                throw new IllegalArgumentException(
                        "Kinh độ không hợp lệ: " + longitude);
            }

            GeometryFactory geometryFactory = new GeometryFactory(
                    new PrecisionModel(),
                    4326);

            Point point = geometryFactory.createPoint(
                    new Coordinate(
                            longitude, // X = kinh độ
                            latitude // Y = vĩ độ
                    ));

            point.setSRID(4326);

            user.setLocation(point);
            user.setLocationUpdatedAt(LocalDateTime.now());

            authUserRepository.save(user);
        }
        // Generate JWT token with role name (no ROLE_ prefix in JWT)
        String token = jwtService.generateToken(
                user.getEmail(),
                user.getAuthId(),
                user.getRole().getName());

        return LoginUserResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole().getName())
                .roleName(user.getRole().getName())
                .roleDisplay(user.getRole().getDisplayName())
                .token(token)
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    // Tạo tài khoản nccdv
    public CreateProviderOwnerResponseDTO createProviderOwner(CreateProviderOwnerRequestDTO request) {

        if (authUserRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email đã tồn tại");
        }

        Role role;

        if ("INDIVIDUAL".equalsIgnoreCase(request.getProviderType())) {
            role = roleRepository.findByName("SERVICE_PROVIDER_INDIVIDUAL")
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy role nhà cung cấp cá nhân"));
        } else if ("ORGANIZATION".equalsIgnoreCase(request.getProviderType())) {
            role = roleRepository.findByName("SERVICE_PROVIDER_ORGANIZATION")
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy role nhà cung cấp tổ chức"));
        } else {
            throw new RuntimeException("Loại nhà cung cấp không hợp lệ");
        }

        AuthUser user = new AuthUser();

        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());

        /*
         * Nếu provider-service gửi password đã BCrypt,
         * auth-service lưu thẳng, không encode thêm lần nữa.
         *
         * Nếu passwordEncoded = false hoặc null,
         * nghĩa là password gốc, auth-service sẽ BCrypt như bình thường.
         */
        if (Boolean.TRUE.equals(request.getPasswordEncoded())) {
            user.setPasswordHash(request.getPassword());
        } else {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }

        user.setDateOfBirth(request.getDateOfBirth());
        user.setGender(request.getGender());
        user.setRole(role);
        user.setStatus("ACTIVE");
        user.setEmailVerified(false);
        user.setPhoneVerified(false);
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());

        AuthUser savedUser = authUserRepository.save(user);

        return new CreateProviderOwnerResponseDTO(
                savedUser.getAuthId(),
                "Tạo tài khoản chủ sở hữu thành công");
    }

    public boolean existsByEmail(String email) {
        return authUserRepository.existsByEmail(email);
    }

    public boolean existsByPhone(String phone) {
        return authUserRepository.existsByPhone(phone);
    }

    // Tạo tài khoản nhân viên

    public CreateEmployeeResponseDTO createEmployee(CreateEmployeeRequestDTO request) {

        if (authUserRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email đã tồn tại");
        }

        if (request.getPhone() != null && authUserRepository.existsByPhone(request.getPhone())) {
            throw new RuntimeException("Số điện thoại đã tồn tại");
        }

        Role employeeRole = roleRepository.findById(4L)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy role nhân viên"));

        AuthUser user = new AuthUser();

        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setDateOfBirth(request.getDateOfBirth());
        user.setGender(request.getGender());
        user.setAvatarUrl(request.getAvatarUrl());
        user.setRole(employeeRole);
        user.setStatus("ACTIVE");
        user.setEmailVerified(false);
        user.setPhoneVerified(false);
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());

        AuthUser savedUser = authUserRepository.save(user);

        return new CreateEmployeeResponseDTO(
                savedUser.getAuthId(),
                "Tạo tài khoản nhân viên thành công");
    }


    public void updateAccountStatus(
            Long authId,
            UpdateAccountStatusRequestDTO request
    ) {

        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy tài khoản"
                ));

        /*
        * =====================================================
        * ACCOUNT DELETION PROTECTION
        * =====================================================
        * Không cho phép thay đổi trạng thái của tài khoản
        * đang xóa hoặc đã xóa.
        */
        if ("DELETED".equalsIgnoreCase(user.getStatus())
                || "DELETION_PENDING".equalsIgnoreCase(user.getStatus())
                || user.getDeletedAt() != null) {

            throw new IllegalStateException(
                    "Không thể thay đổi trạng thái của tài khoản "
                    + "đang xóa hoặc đã bị xóa."
            );
        }

        /*
        * Không cho phép sử dụng chức năng quản trị trạng thái
        * để chuyển tài khoản sang DELETED hoặc
        * DELETION_PENDING, bỏ qua quy trình kiểm tra.
        */
        String requestedStatus = request.getStatus();

        if (requestedStatus == null
                || requestedStatus.isBlank()) {
            throw new IllegalArgumentException(
                    "Trạng thái tài khoản không hợp lệ."
            );
        }

        if ("DELETED".equalsIgnoreCase(requestedStatus)
                || "DELETION_PENDING".equalsIgnoreCase(requestedStatus)) {

            throw new IllegalArgumentException(
                    "Không được xóa tài khoản bằng API "
                    + "cập nhật trạng thái thông thường."
            );
        }

        user.setStatus(requestedStatus);
        user.setBanReason(request.getReason());

        if ("SUSPENDED".equalsIgnoreCase(requestedStatus)) {

            if (request.getSuspendDays() == null
                    || request.getSuspendDays() <= 0) {

                throw new RuntimeException(
                        "Số ngày khóa phải lớn hơn 0."
                );
            }

            user.setSuspendedUntil(
                    LocalDateTime.now()
                            .plusDays(request.getSuspendDays())
            );

        } else {
            user.setSuspendedUntil(null);
        }

        user.setUpdatedAt(LocalDateTime.now());

        authUserRepository.save(user);
    }


}
