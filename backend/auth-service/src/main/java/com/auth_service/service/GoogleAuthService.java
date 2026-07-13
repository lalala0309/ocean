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

    @Value("${spring.security.oauth2.client.registration.google.client-id}")
    private String clientId;

    private final AuthUserRepository authUserRepository;
    private final AuthViolationRepository authViolationRepository; // ← thêm
    private final RoleRepository roleRepository;
    private final JwtService jwtService;

    public LoginUserResponseDTO loginWithGoogle(GoogleLoginRequestDTO requestDTO) {
        try {
            // Xác thực idToken với Google
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                    new NetHttpTransport(),
                    new GsonFactory())
                    .setAudience(Collections.singletonList(clientId))
                    .build();

            GoogleIdToken idToken = verifier.verify(requestDTO.getIdToken());
            if (idToken == null) {
                throw new RuntimeException("Token Google không hợp lệ!");
            }

            // Lấy thông tin từ Google
            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            String nameFromGoogle = (String) payload.get("name");
            String avatarFromGoogle = (String) payload.get("picture");

            // Kiểm tra user đã tồn tại chưa
            Optional<AuthUser> userOptional = authUserRepository.findByEmail(email);
            AuthUser authUser;

            if (userOptional.isEmpty()) {
                Role defaultRole = roleRepository.findById(5L)
                        .orElseThrow(() -> new RuntimeException(
                                "Không tìm thấy role mặc định!"));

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

            /*
             * Kiểm tra tài khoản trước khi tạo JWT
             * User mới (authId == null) → bỏ qua, cho đăng ký bình thường
             * User cũ → check BANNED / INACTIVE / đang bị khóa tạm thời
             * Ném RuntimeException → AuthController bắt → trả 400 + message
             */
            validateUserStatus(authUser);

            /*
             * Lưu vị trí người dùng đăng nhập Google
             */
            if (requestDTO.getLatitude() != null
                    && requestDTO.getLongitude() != null) {

                double latitude = requestDTO.getLatitude();
                double longitude = requestDTO.getLongitude();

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

                authUser.setLocation(point);
                authUser.setLocationUpdatedAt(LocalDateTime.now());
            }

            // Lưu DB
            authUserRepository.save(authUser);

            String token = jwtService.generateToken(
                    authUser.getEmail(),
                    authUser.getAuthId(),
                    authUser.getRole().getName());

            // Trả về DTO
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
            throw new RuntimeException(
                    "Lỗi xử lý đăng nhập Google: " + e.getMessage());
        }
    }

    /*
     * CHẶN NGAY LÚC ĐĂNG NHẬP:
     *
     * authId == null → user mới, chưa có trong DB
     * → bỏ qua toàn bộ, cho tạo tài khoản
     *
     * BANNED → bị ban vĩnh viễn
     * INACTIVE → chưa kích hoạt
     * locks → đang bị khóa tạm thời, chưa hết hạn
     */
    private void validateUserStatus(AuthUser authUser) {

        if (authUser.getAuthId() == null)
            return;

        if ("BANNED".equals(authUser.getStatus())) {
            throw new RuntimeException(
                    "Tài khoản đã bị vô hiệu hóa vĩnh viễn.");
        }

        if ("INACTIVE".equals(authUser.getStatus())) {
            throw new RuntimeException(
                    "Tài khoản chưa được kích hoạt.");
        }

        List<AuthViolation> locks = authViolationRepository
                .findByUser_AuthIdAndIsActiveTrueAndUnlockAtAfter(
                        authUser.getAuthId(), LocalDateTime.now());

        if (!locks.isEmpty()) {
            AuthViolation v = locks.get(0);
            throw new RuntimeException(
                    "Tài khoản bị khóa đến " + v.getUnlockAt()
                            + ". Lý do: " + v.getReason());
        }
    }
}
