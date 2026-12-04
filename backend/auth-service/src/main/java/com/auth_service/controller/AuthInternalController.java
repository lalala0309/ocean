package com.auth_service.controller;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.AuthLocationDTO;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/internal")
@RequiredArgsConstructor
public class AuthInternalController {

    // Giới hạn số lượng ID trong mỗi truy vấn batch.
    private static final int LOCATION_BATCH_SIZE = 500;

    // Repository phục vụ truy vấn vị trí người dùng.
    private final AuthUserRepository authUserRepository;

    /**
     * Lấy vị trí của nhiều người dùng.
     *
     * Loại bỏ ID trùng và chia batch khi danh sách lớn.
     * Giữ nguyên dữ liệu và định dạng response hiện tại.
     */
    @GetMapping("/locations")
    public ResponseEntity<List<AuthLocationDTO>> getLocationsByAuthIds(
            @RequestParam List<Long> authIds) {

        if (authIds == null || authIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Chuẩn hóa danh sách ID trước khi truy vấn.
        List<Long> uniqueIds = authIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (uniqueIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Khởi tạo danh sách với dung lượng phù hợp.
        List<AuthLocationDTO> result = new ArrayList<>(uniqueIds.size());

        // Truy vấn theo từng batch để giới hạn kích thước SQL.
        for (int start = 0; start < uniqueIds.size(); start += LOCATION_BATCH_SIZE) {

            int end = Math.min(
                    start + LOCATION_BATCH_SIZE,
                    uniqueIds.size());

            List<Long> batch = uniqueIds.subList(
                    start,
                    end);

            List<Object[]> rows = authUserRepository.findLocationsByAuthIds(batch);

            for (Object[] row : rows) {
                result.add(toLocationDTO(row));
            }
        }

        return ResponseEntity.ok(result);
    }

    /**
     * Ánh xạ kết quả Projection sang DTO vị trí.
     * Giữ nguyên thứ tự và cách chuyển đổi tọa độ.
     */
    private AuthLocationDTO toLocationDTO(Object[] row) {

        return new AuthLocationDTO(
                ((Number) row[0]).longValue(),

                row[1] == null
                        ? null
                        : ((Number) row[1]).doubleValue(),

                row[2] == null
                        ? null
                        : ((Number) row[2]).doubleValue());
    }
}
