package com.provider_service.entity;

import java.time.LocalDateTime;

import com.provider_service.enums.ProviderStatisticEventType;

import jakarta.persistence.*;
import lombok.*;

/**
 * Ghi nhận các sự kiện thống kê đã xử lý
 * để chống cộng trùng khi booking-service / review-service retry.
 */
@Entity
@Table(name = "provider_statistic_events", uniqueConstraints = {
        @UniqueConstraint(name = "uk_provider_statistic_event_type_reference", columnNames = {
                "event_type",
                "reference_id"
        })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderStatisticEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "event_id")
    private Long eventId;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 50)
    private ProviderStatisticEventType eventType;

    /**
     * bookingId hoặc reviewId tùy theo eventType.
     */
    @Column(name = "reference_id", nullable = false)
    private Long referenceId;

    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    @Column(name = "employee_id")
    private Long employeeId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}