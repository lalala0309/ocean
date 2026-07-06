package com.moderation_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "image_scan_results")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ImageScanResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "result_id")
    private Long resultId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "log_id", nullable = false)
    private ModerationLog log;

    @Column(name = "is_safe")
    private Boolean isSafe = true;

    @Column(name = "violence_score", precision = 5, scale = 2)
    private BigDecimal violenceScore = BigDecimal.ZERO;

    @Column(name = "blood_score", precision = 5, scale = 2)
    private BigDecimal bloodScore = BigDecimal.ZERO;

    @Column(name = "dead_body_score", precision = 5, scale = 2)
    private BigDecimal deadBodyScore = BigDecimal.ZERO;

    @Column(name = "weapon_score", precision = 5, scale = 2)
    private BigDecimal weaponScore = BigDecimal.ZERO;

    @Column(name = "horror_score", precision = 5, scale = 2)
    private BigDecimal horrorScore = BigDecimal.ZERO;

    @Column(name = "gore_score", precision = 5, scale = 2)
    private BigDecimal goreScore = BigDecimal.ZERO;

    @Column(name = "adult_content_score", precision = 5, scale = 2)
    private BigDecimal adultContentScore = BigDecimal.ZERO;

    @Column(name = "nudity_detected")
    private Boolean nudityDetected = false;

    @Column(name = "object_detected", columnDefinition = "TEXT")
    private String objectDetected;

    @Column(name = "confidence_score", precision = 5, scale = 2)
    private BigDecimal confidenceScore = BigDecimal.ZERO;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}
