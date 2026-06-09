package com.auth_service.service;

import java.time.LocalDateTime;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.auth_service.dto.AuthResponseDTO;
import com.auth_service.dto.CreateEmployeeRequestDTO;
import com.auth_service.dto.CreateEmployeeResponseDTO;
import com.auth_service.dto.CreateProviderOwnerRequestDTO;
import com.auth_service.dto.CreateProviderOwnerResponseDTO;
import com.auth_service.dto.LoginUserRequestDTO;
import com.auth_service.dto.RegisterRequestDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.entity.Role;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.repository.RoleRepository;
import com.auth_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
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
    public AuthResponseDTO login(LoginUserRequestDTO request) {

        AuthUser user = authUserRepository
                .findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email không tồn tại"));

        boolean isMatch = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash());

        if (!isMatch) {
            throw new RuntimeException("Mật khẩu không đúng");
        }

        /*
         * Lưu vị trí hiện tại của người dùng khi đăng nhập
         *
         * Frontend sẽ lấy GPS từ thiết bị và gửi lên:
         * - latitude (vĩ độ)
         * - longitude (kinh độ)
         *
         * Database lưu vị trí bằng kiểu POINT SRID 4326
         * POINT lưu theo thứ tự: POINT(longitude latitude)
         *
         */
        System.out.println("Latitude backend nhận: " + request.getLatitude());
        System.out.println("Longitude backend nhận: " + request.getLongitude());
        if (request.getLatitude() != null && request.getLongitude() != null) {

            // Tạo GeometryFactory theo chuẩn GPS SRID 4326
            GeometryFactory geometryFactory = new GeometryFactory(new PrecisionModel(), 4326);
            // Tạo Point từ kinh độ và vĩ độ
            Point point = geometryFactory.createPoint(
                    new Coordinate(
                            request.getLongitude(),
                            request.getLatitude()));

            // Gán SRID 4326 cho Point
            point.setSRID(4326);

            // Lưu vị trí hiện tại của người dùng vào cột location
            user.setLocation(point);

            // Lưu thời điểm cập nhật vị trí gần nhất
            user.setLocationUpdatedAt(LocalDateTime.now());

            // Cập nhật user vào database
            authUserRepository.save(user);
        }

        UserDetails userDetails = User
                .withUsername(user.getEmail())
                .password(user.getPasswordHash())
                .authorities(user.getRole().getName())
                .build();

        String token = jwtService.generateToken(userDetails);

        return AuthResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().getName())
                .roleName(user.getRole().getName())
                .roleDisplay(user.getRole().getDisplayName())
                .token(token)
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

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
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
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

    //Tạo tài khoản nhân viên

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

    
}
