package com.auth_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "auth_reputation_penalty_events")
@Getter
@Setter
public class AuthReputationPenaltyEvent {

    @Id
    @Column(name = "booking_id")
    private Long bookingId;

    @Column(
            name = "customer_id",
            nullable = false
    )
    private Long customerId;

    @Column(
            name = "penalty_type",
            nullable = false,
            length = 50
    )
    private String penaltyType;

    @Column(
            name = "penalty_points",
            nullable = false
    )
    private Integer penaltyPoints;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;
}