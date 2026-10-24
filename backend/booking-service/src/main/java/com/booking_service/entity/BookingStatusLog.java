package com.booking_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "booking_status_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingStatusLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Long logId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "booking_id",
            nullable = false
    )
    private Booking booking;

    @Column(name = "old_status")
    private String oldStatus;

    @Column(
            name = "new_status",
            nullable = false
    )
    private String newStatus;

    @Column(
            name = "changed_by",
            nullable = false
    )
    private String changedBy;

    @Column(columnDefinition = "TEXT")
    private String note;

    // =====================================================
    // THỜI GIAN THAY ĐỔI TRẠNG THÁI
    // =====================================================

    @Column(
            name = "changed_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime changedAt;

    // =====================================================
    // TỰ ĐỘNG GÁN THỜI GIAN KHI TẠO LOG
    // =====================================================

    @PrePersist
    public void onCreate() {

        if (changedAt == null) {
            changedAt = LocalDateTime.now();
        }
    }
}