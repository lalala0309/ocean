
// StatisticEvent.java
package com.service_service.entity;

import java.time.LocalDateTime;

import com.service_service.enums.StatisticEventType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "statistic_events", uniqueConstraints = {
        @UniqueConstraint(name = "uk_statistic_event_type_reference", columnNames = {
                "event_type",
                "reference_id"
        })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StatisticEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "event_id")
    private Long eventId;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 50)
    private StatisticEventType eventType;

    /**
     * bookingId hoặc reviewId tùy theo eventType.
     */
    @Column(name = "reference_id", nullable = false)
    private Long referenceId;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Column(name = "package_id")
    private Long packageId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
