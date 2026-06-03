package com.search_service.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "popular_search")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PopularSearch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "popular_search_id")
    private Long popularSearchId;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "keyword", length = 255)
    private String keyword;

    @Column(name = "radius_km")
    private BigDecimal radiusKm;

    @Column(name = "search_count")
    private Integer searchCount;

    @Column(name = "date_recorded")
    private LocalDate dateRecorded;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
