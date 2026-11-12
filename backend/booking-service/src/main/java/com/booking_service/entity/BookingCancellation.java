
package com.booking_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "booking_cancellations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingCancellation {

    // =====================================================
    // ID BẢN GHI HỦY
    // =====================================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "cancellation_id")
    private Long cancellationId;

    // =====================================================
    // BOOKING
    // Mỗi Booking chỉ có tối đa một bản ghi hủy
    // =====================================================

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "booking_id",
            nullable = false,
            unique = true
    )
    private Booking booking;

    // =====================================================
    // NGƯỜI HỦY
    // Ví dụ: CUSTOMER:12
    // =====================================================

    @Column(
            name = "cancelled_by",
            nullable = false,
            length = 255
    )
    private String cancelledBy;

    // =====================================================
    // LÝ DO HỦY
    // =====================================================

    @Column(
            name = "reason",
            nullable = false,
            columnDefinition = "TEXT"
    )
    private String reason;

    // =====================================================
    // THỜI ĐIỂM HỦY
    // =====================================================

    @Column(
            name = "cancelled_at",
            updatable = false
    )
    private LocalDateTime cancelledAt;

    // =====================================================
    // TỰ ĐỘNG GÁN THỜI GIAN KHI TẠO
    // =====================================================

    @PrePersist
    public void onCreate() {

        if (cancelledAt == null) {
            cancelledAt = LocalDateTime.now();
        }
    }
}
