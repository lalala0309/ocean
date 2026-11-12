
package com.search_service.entity;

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
    name = "search_map_service_history",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_map_service_history_user_key",
            columnNames = {
                "auth_id",
                "search_key"
            }
        )
    },
    indexes = {
        @Index(
            name = "idx_map_service_history_recent",
            columnList = "auth_id, last_searched_at"
        )
    }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MapServiceSearchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private Long historyId;

    // Chủ sở hữu lịch sử - ID từ AUTH-SERVICE
    @Column(
        name = "auth_id",
        nullable = false
    )
    private Long authId;

    // Từ khóa khách hàng tìm kiếm
    @Column(
        name = "keyword",
        length = 255
    )
    private String keyword;

    // ID danh mục khách hàng lựa chọn
    @Column(name = "category_id")
    private Long categoryId;

    // Tên danh mục tại thời điểm tìm kiếm
    @Column(
        name = "category_name",
        length = 255
    )
    private String categoryName;

    // SHA-256 dùng để nhận diện tìm kiếm trùng
    @Column(
        name = "search_key",
        length = 64,
        nullable = false,
        columnDefinition =
            "char(64) CHARACTER SET ascii COLLATE ascii_bin"
    )
    private String searchKey;

    // Số kết quả tại lần tìm kiếm gần nhất
    @Column(
        name = "result_count",
        nullable = false
    )
    private Integer resultCount;

    // Tổng số lần khách tìm lại
    @Column(
        name = "search_count",
        nullable = false
    )
    private Integer searchCount;

    // Thời điểm tạo bản ghi
    @Column(
        name = "created_at",
        nullable = false,
        columnDefinition = "datetime(6)"
    )
    private LocalDateTime createdAt;

    // Lần tìm kiếm gần nhất
    @Column(
        name = "last_searched_at",
        nullable = false,
        columnDefinition = "datetime(6)"
    )
    private LocalDateTime lastSearchedAt;
}
