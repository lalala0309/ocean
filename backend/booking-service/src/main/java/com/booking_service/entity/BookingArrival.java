package com.booking_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.EnumType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "booking_arrivals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingArrival {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "arrival_id")
    private Long arrivalId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "booking_id",
            nullable = false,
            unique = true
    )
    private Booking booking;

    @Column(name = "reported_by_user_id", nullable = false)
    private Long reportedByUserId;

    @Column(name = "reported_at", nullable = false)
    private LocalDateTime reportedAt;

    @Column(
            name = "reported_latitude",
            nullable = false,
            precision = 10,
            scale = 7
    )
    private BigDecimal reportedLatitude;

    @Column(
            name = "reported_longitude",
            nullable = false,
            precision = 10,
            scale = 7
    )
    private BigDecimal reportedLongitude;

    @Column(
            name = "distance_meters",
            nullable = false,
            precision = 10,
            scale = 2
    )
    private BigDecimal distanceMeters;

    @Column(
            name = "gps_accuracy_meters",
            precision = 10,
            scale = 2
    )
    private BigDecimal gpsAccuracyMeters;

    @Column(name = "gps_updated_at", nullable = false)
    private LocalDateTime gpsUpdatedAt;

    @Column(name = "waiting_deadline", nullable = false)
    private LocalDateTime waitingDeadline;

    @Builder.Default
    @Column(name = "customer_met_confirmed", nullable = false)
    private Boolean customerMetConfirmed = false;

    @Column(name = "customer_met_confirmed_at")
    private LocalDateTime customerMetConfirmedAt;

    @Builder.Default
    @Column(name = "staff_reported_not_met", nullable = false)
    private Boolean staffReportedNotMet = false;

    @Column(name = "staff_reported_not_met_at")
    private LocalDateTime staffReportedNotMetAt;

    @Column(name = "service_started_at")
    private LocalDateTime serviceStartedAt;

        @Enumerated(EnumType.STRING)
        @Column(name = "no_show_result", length = 80)
        private NoShowResult noShowResult;

    @Column(name = "no_show_processed_at")
    private LocalDateTime noShowProcessedAt;

    @Builder.Default
        @Column(
                name = "customer_cancel_reported",
                nullable = false
        )
        private Boolean customerCancelReported = false;

        @Column(name = "customer_cancel_reported_at")
        private LocalDateTime customerCancelReportedAt;

        @Column(name = "customer_cancel_reported_by")
        private Long customerCancelReportedBy;

        @Builder.Default
        @Column(
                name = "customer_cancel_confirmed",
                nullable = false
        )
        private Boolean customerCancelConfirmed = false;

        @Column(name = "customer_cancel_confirmed_at")
        private LocalDateTime customerCancelConfirmedAt;

    @Column(
            name = "created_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime updatedAt;
}