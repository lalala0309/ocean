package com.auth_service.service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.auth_service.dto.GoogleLoginRequestDTO;
import com.auth_service.dto.LoginUserResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.entity.AuthViolation;
import com.auth_service.entity.Role;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.repository.AuthViolationRepository;
import com.auth_service.repository.RoleRepository;
import com.auth_service.security.jwt.JwtService;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GoogleAuthService {

    // Factory tọa độ dùng chung, không tạo lại mỗi lần đăng nhập.
    private static final GeometryFactory GEOMETRY_FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

    // Cấu hình OAuth và các thành phần xử lý tài khoản.
    @Value("${spring.security.oauth2.client.registration.google.client-id}")
    private String clientId;

    private final AuthUserRepository authUserRepository;
    private final AuthViolationRepository authViolationRepository;
    private final RoleRepository roleRepository;
    private final JwtService jwtService;

    // Verifier dùng chung giữa các request, thư viện tự quản lý khóa Google.
    private volatile GoogleIdTokenVerifier tokenVerifier;

    /** Khởi tạo verifier một lần, không cache kết quả xác thực token. */
    private GoogleIdTokenVerifier getTokenVerifier() {
        GoogleIdTokenVerifier current = tokenVerifier;
        if (current == null) {
            synchronized (this) {
                current = tokenVerifier;
                if (current == null) {
                    current = new GoogleIdTokenVerifier.Builder(
                            new NetHttpTransport(), new GsonFactory())
                            .setAudience(Collections.singletonList(clientId))
                            .build();
                    tokenVerifier = current;
                }
            }
        }
        return current;
    }

    /** Xác thực Google, cập nhật tài khoản và phát hành JWT như luồng cũ. */
    public LoginUserResponseDTO loginWithGoogle(GoogleLoginRequestDTO requestDTO) {
        try {
            GoogleIdToken idToken = getTokenVerifier().verify(requestDTO.getIdToken());
            if (idToken == null) {
                throw new RuntimeException("Token Google không hợp lệ!");
            }

            // Đọc thông tin Google và lấy Role cùng truy vấn tài khoản.
            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            String nameFromGoogle = (String) payload.get("name");
            String avatarFromGoogle = (String) payload.get("picture");

            Optional<AuthUser> userOptional = authUserRepository.findByEmailWithRole(email);
            AuthUser authUser;

            if (userOptional.isEmpty()) {
                Role defaultRole = roleRepository.findById(5L)
                        .orElseThrow(() -> new RuntimeException("Không tìm thấy role mặc định!"));

                authUser = new AuthUser();
                authUser.setRole(defaultRole);
                authUser.setEmail(email);
                authUser.setFullName(nameFromGoogle);
                authUser.setAvatarUrl(avatarFromGoogle);
                authUser.setPasswordHash("");
                authUser.setStatus("ACTIVE");
                authUser.setEmailVerified(true);
                authUser.setPhoneVerified(false);
                authUser.setCreatedAt(LocalDateTime.now());
                authUser.setUpdatedAt(LocalDateTime.now());
            } else {
                authUser = userOptional.get();
                authUser.setFullName(nameFromGoogle);
                authUser.setAvatarUrl(avatarFromGoogle);
                authUser.setUpdatedAt(LocalDateTime.now());
            }

            // Kiểm tra trạng thái trước khi lưu và phát hành JWT.
            validateUserStatus(authUser);
            updateLocation(authUser, requestDTO);
            authUserRepository.save(authUser);

            String token = jwtService.generateToken(
                    authUser.getEmail(), authUser.getAuthId(), authUser.getRole().getName());

            return LoginUserResponseDTO.builder()
                    .authId(authUser.getAuthId())
                    .fullName(authUser.getFullName())
                    .email(authUser.getEmail())
                    .role(authUser.getRole().getName())
                    .roleName(authUser.getRole().getName())
                    .roleDisplay(authUser.getRole().getDisplayName())
                    .token(token)
                    .avatarUrl(authUser.getAvatarUrl())
                    .build();
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Lỗi xử lý đăng nhập Google: " + e.getMessage());
        }
    }

    /** Lưu tọa độ nếu request có đủ vĩ độ và kinh độ. */
    private void updateLocation(AuthUser user, GoogleLoginRequestDTO request) {
        if (request.getLatitude() == null || request.getLongitude() == null) {
            return;
        }
        double latitude = request.getLatitude();
        double longitude = request.getLongitude();
        if (latitude < -90 || latitude > 90) {
            throw new IllegalArgumentException("Vĩ độ không hợp lệ: " + latitude);
        }
        if (longitude < -180 || longitude > 180) {
            throw new IllegalArgumentException("Kinh độ không hợp lệ: " + longitude);
        }
        Point point = GEOMETRY_FACTORY.createPoint(new Coordinate(longitude, latitude));
        point.setSRID(4326);
        user.setLocation(point);
        user.setLocationUpdatedAt(LocalDateTime.now());
    }

    /** Giữ nguyên điều kiện và thông báo khóa tài khoản hiện tại. */
    private void validateUserStatus(AuthUser authUser) {
        if (authUser.getAuthId() == null) {
            return;
        }
        if ("BANNED".equals(authUser.getStatus())) {
            throw new RuntimeException("Tài khoản đã bị vô hiệu hóa vĩnh viễn.");
        }
        if ("INACTIVE".equals(authUser.getStatus())) {
            throw new RuntimeException("Tài khoản chưa được kích hoạt.");
        }
        List<AuthViolation> locks = authViolationRepository
                .findByUser_AuthIdAndIsActiveTrueAndUnlockAtAfter(
                        authUser.getAuthId(), LocalDateTime.now());
        if (!locks.isEmpty()) {
            AuthViolation v = locks.get(0);
            throw new RuntimeException("Tài khoản bị khóa đến " + v.getUnlockAt()
                    + ". Lý do: " + v.getReason());
        }
    }
}
