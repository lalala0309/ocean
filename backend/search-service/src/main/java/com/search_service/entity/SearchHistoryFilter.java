package com.search_service.entity;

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
        name = "search_history_filters",
        indexes = {
                @Index(name = "idx_search_filter_search_key", columnList = "search_id, filter_key")
        }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SearchHistoryFilter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "filter_id")
    private Long filterId;

    @Column(name = "search_id", nullable = false)
    private Long searchId;

    @Column(name = "filter_key", length = 100, nullable = false)
    private String filterKey;

    @Column(name = "filter_value", length = 255)
    private String filterValue;
}
