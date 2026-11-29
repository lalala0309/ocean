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
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "search_histories",
        indexes = {
                @Index(name = "idx_search_history_user_recent", columnList = "user_id, searched_at"),
                @Index(name = "idx_search_history_user_key", columnList = "user_id, history_key, searched_at, history_id")
        }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SearchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private Long historyId;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "keyword", length = 255)
    private String keyword;

    @Column(name = "radius_km")
    private BigDecimal radiusKm;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "result_count")
    private Integer resultCount;

    @Column(name = "searched_at")
    private LocalDateTime searchedAt;

    @Column(name = "history_key", length = 64)
    private String historyKey;
}
