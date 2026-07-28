package com.provider_service.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthLocationDTO;
import com.provider_service.dto.ProviderDashboardLocationDTO;
import com.provider_service.entity.ProviderAddress;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderAddressRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers")
@RequiredArgsConstructor
public class ProviderAddressLocationController {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderAddressRepository providerAddressRepository;
    private final AuthClient authClient;

    private final GeometryFactory geometryFactory =
            new GeometryFactory(
                    new PrecisionModel(),
                    4326
            );

    /*
     * API lấy vị trí để hiển thị trên Dashboard.
     *
     * ORGANIZATION:
     * lấy vị trí cửa hàng trong provider_addresses.
     *
     * INDIVIDUAL:
     * lấy vị trí gần nhất trong auth-service.
     */
    @GetMapping("/profile/{userId}/dashboard-location")
    public ResponseEntity<ProviderDashboardLocationDTO>
    getDashboardLocation(
            @PathVariable Long userId
    ) {
        ProviderProfile profile =
                providerProfileRepository
                        .findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Không tìm thấy hồ sơ nhà cung cấp."
                                )
                        );

        if (
                "ORGANIZATION".equalsIgnoreCase(
                        profile.getProviderType()
                )
        ) {
            ProviderAddress address =
                    providerAddressRepository
                            .findByProvider_ProfileIdAndIsPrimaryTrue(
                                    profile.getProfileId()
                            )
                            .orElse(null);

            Point location =
                    address == null
                            ? null
                            : address.getLocation();

            ProviderDashboardLocationDTO response =
                    ProviderDashboardLocationDTO.builder()
                            .profileId(
                                    profile.getProfileId()
                            )
                            .userId(
                                    profile.getUserId()
                            )
                            .providerType(
                                    profile.getProviderType()
                            )
                            .shopName(
                                    profile.getShopName()
                            )
                            .longitude(
                                    location == null
                                            ? null
                                            : location.getX()
                            )
                            .latitude(
                                    location == null
                                            ? null
                                            : location.getY()
                            )
                            .source(
                                    "ORGANIZATION_ADDRESS"
                            )
                            .build();

            return ResponseEntity.ok(response);
        }

        List<AuthLocationDTO> locations =
                authClient.getLocationsByAuthIds(
                        List.of(userId)
                );

        AuthLocationDTO authLocation =
                locations == null ||
                locations.isEmpty()
                        ? null
                        : locations.get(0);

        ProviderDashboardLocationDTO response =
                ProviderDashboardLocationDTO.builder()
                        .profileId(
                                profile.getProfileId()
                        )
                        .userId(
                                profile.getUserId()
                        )
                        .providerType(
                                profile.getProviderType()
                        )
                        .shopName(
                                profile.getShopName()
                        )
                        .longitude(
                                authLocation == null
                                        ? null
                                        : authLocation.getLongitude()
                        )
                        .latitude(
                                authLocation == null
                                        ? null
                                        : authLocation.getLatitude()
                        )
                        .source(
                                "AUTH_LOGIN_LOCATION"
                        )
                        .build();

        return ResponseEntity.ok(response);
    }

    /*
     * Lấy vị trí đăng nhập gần nhất trong auth-service
     * rồi lưu vào provider_addresses.location.
     *
     * Chỉ dùng cho nhà cung cấp tổ chức.
     */
    @PutMapping("/profile/{userId}/address/location")
    public ResponseEntity<ProviderDashboardLocationDTO>
    updateAddressLocationFromAuth(
            @PathVariable Long userId
    ) {
        ProviderProfile profile =
                providerProfileRepository
                        .findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Không tìm thấy hồ sơ nhà cung cấp."
                                )
                        );

        if (
                !"ORGANIZATION".equalsIgnoreCase(
                        profile.getProviderType()
                )
        ) {
            throw new IllegalArgumentException(
                    "Chỉ nhà cung cấp dịch vụ tập thể mới được cập nhật tọa độ cửa hàng."
            );
        }

        List<AuthLocationDTO> locations =
                authClient.getLocationsByAuthIds(
                        List.of(userId)
                );

        if (
                locations == null ||
                locations.isEmpty()
        ) {
            throw new IllegalArgumentException(
                    "Tài khoản chưa có vị trí đăng nhập. Vui lòng đăng nhập lại và cho phép lấy vị trí."
            );
        }

        AuthLocationDTO authLocation =
                locations.get(0);

        if (
                authLocation.getLongitude() == null ||
                authLocation.getLatitude() == null
        ) {
            throw new IllegalArgumentException(
                    "Vị trí đăng nhập chưa hợp lệ."
            );
        }

        validateCoordinates(
                authLocation.getLatitude(),
                authLocation.getLongitude()
        );

        Point point =
                geometryFactory.createPoint(
                        new Coordinate(
                                authLocation.getLongitude(),
                                authLocation.getLatitude()
                        )
                );

        point.setSRID(4326);

        ProviderAddress address =
                providerAddressRepository
                        .findByProvider_ProfileIdAndIsPrimaryTrue(
                                profile.getProfileId()
                        )
                        .orElseGet(() -> {
                            ProviderAddress newAddress =
                                    new ProviderAddress();

                            newAddress.setProvider(profile);
                            newAddress.setIsPrimary(true);

                            /*
                             * Chỉ nên giữ chuỗi rỗng nếu database hiện tại
                             * bắt buộc NOT NULL.
                             */
                            newAddress.setProvinceCode("");
                            newAddress.setCommuneCode("");

                            return newAddress;
                        });

        address.setLocation(point);

        providerAddressRepository.save(address);

        ProviderDashboardLocationDTO response =
                ProviderDashboardLocationDTO.builder()
                        .profileId(
                                profile.getProfileId()
                        )
                        .userId(
                                profile.getUserId()
                        )
                        .providerType(
                                profile.getProviderType()
                        )
                        .shopName(
                                profile.getShopName()
                        )
                        .longitude(
                                point.getX()
                        )
                        .latitude(
                                point.getY()
                        )
                        .source(
                                "ORGANIZATION_ADDRESS"
                        )
                        .updatedAt(
                                LocalDateTime.now()
                        )
                        .build();

        return ResponseEntity.ok(response);
    }

    private void validateCoordinates(
            Double latitude,
            Double longitude
    ) {
        if (
                latitude < -90 ||
                latitude > 90
        ) {
            throw new IllegalArgumentException(
                    "Vĩ độ không hợp lệ."
            );
        }

        if (
                longitude < -180 ||
                longitude > 180
        ) {
            throw new IllegalArgumentException(
                    "Kinh độ không hợp lệ."
            );
        }
    }
}