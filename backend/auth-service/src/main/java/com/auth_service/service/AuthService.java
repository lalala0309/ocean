package com.auth_service.service;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.auth_service.dto.AuthResponseDTO;
import com.auth_service.dto.LoginUserRequestDTO;
import com.auth_service.dto.RegisterRequestDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.entity.Role;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.security.jwt.JwtService;

@Service
public class AuthService {

    @Autowired
    private AuthUserRepository authUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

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
        user.setCreatedAt(LocalDateTime.now());
        // Mã hóa password
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));

        // Trạng thái mặc định
        user.setStatus("ACTIVE");
        user.setEmailVerified(true);
        user.setPhoneVerified(true);

        user.setAvatarUrl("https://ui-avatars.com/api/?name="
        + request.getFullName().replace(" ", "+")
        + "&background=2F416D&color=fff&size=200");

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
}