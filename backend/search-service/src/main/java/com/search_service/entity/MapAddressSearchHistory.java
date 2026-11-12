
package com.search_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "search_map_address_history",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_map_address_history_user_key",
            columnNames = {
                "auth_id",
                "location_key"
            }
        )
    },
    indexes = {
        @Index(
            name = "idx_map_address_history_recent",
            columnList = "auth_id, last_selected_at"
        )
    }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MapAddressSearchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private Long historyId;

    // Chủ sở hữu lịch sử
    @Column(
        name = "auth_id",
        nullable = false
    )
    private Long authId;

    // Địa chỉ được khách xác nhận
    @Column(
        name = "formatted_address",
        length = 500,
        nullable = false
    )
    private String formattedAddress;

    // Place ID từ Goong, nếu có
    @Column(
        name = "place_id",
        length = 255
    )
    private String placeId;

    // Vĩ độ: DECIMAL(10,7)
    @Column(
        name = "latitude",
        precision = 10,
        scale = 7,
        nullable = false
    )
    private BigDecimal latitude;

    // Kinh độ: DECIMAL(10,7)
    @Column(
        name = "longitude",
        precision = 10,
        scale = 7,
        nullable = false
    )
    private BigDecimal longitude;

    // SHA-256 dùng để nhận diện địa điểm trùng
    @Column(
        name = "location_key",
        length = 64,
        nullable = false,
        columnDefinition =
            "char(64) CHARACTER SET ascii COLLATE ascii_bin"
    )
    private String locationKey;

    // Tổng số lần khách chọn địa điểm
    @Column(
        name = "selected_count",
        nullable = false
    )
    private Integer selectedCount;

    // Thời điểm tạo bản ghi
    @Column(
        name = "created_at",
        nullable = false,
        columnDefinition = "datetime(6)"
    )
    private LocalDateTime createdAt;

    // Lần chọn địa chỉ gần nhất
    @Column(
        name = "last_selected_at",
        nullable = false,
        columnDefinition = "datetime(6)"
    )
    private LocalDateTime lastSelectedAt;
}
