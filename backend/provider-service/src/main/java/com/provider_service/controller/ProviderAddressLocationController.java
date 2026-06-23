package com.provider_service.controller;

import java.util.List;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthLocationDTO;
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
            new GeometryFactory(new PrecisionModel(), 4326);

    @PutMapping("/profile/{userId}/address/location")
    public ResponseEntity<?> updateAddressLocationFromAuth(
            @PathVariable Long userId
    ) {
        ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp."));

        if (!"ORGANIZATION".equalsIgnoreCase(profile.getProviderType())) {
            return ResponseEntity.badRequest().body(
                    "Chỉ nhà cung cấp dịch vụ tập thể mới được cập nhật tọa độ cửa hàng."
            );
        }

        List<AuthLocationDTO> locations = authClient.getLocationsByAuthIds(List.of(userId));

        if (locations == null || locations.isEmpty()) {
            return ResponseEntity.badRequest().body(
                    "Tài khoản chưa có vị trí đăng nhập. Vui lòng đăng nhập lại và cho phép lấy vị trí."
            );
        }

        AuthLocationDTO location = locations.get(0);

        if (location.getLongitude() == null || location.getLatitude() == null) {
            return ResponseEntity.badRequest().body(
                    "Vị trí đăng nhập chưa hợp lệ."
            );
        }

        var point = geometryFactory.createPoint(
                new Coordinate(location.getLongitude(), location.getLatitude())
        );
        point.setSRID(4326);

        ProviderAddress address = providerAddressRepository
                .findByProvider_ProfileIdAndIsPrimaryTrue(profile.getProfileId())
                .orElseGet(() -> {
                    ProviderAddress newAddress = new ProviderAddress();
                    newAddress.setProvider(profile);
                    newAddress.setIsPrimary(true);
                    // province_code, commune_code là NOT NULL — đặt giá trị tạm,
                    // sau này cập nhật địa chỉ đầy đủ sẽ ghi đè lại
                    newAddress.setProvinceCode("");
                    newAddress.setCommuneCode("");
                    return newAddress;
                });

        address.setLocation(point);
        providerAddressRepository.save(address);

        return ResponseEntity.ok("Cập nhật tọa độ cửa hàng thành công.");
    }
}