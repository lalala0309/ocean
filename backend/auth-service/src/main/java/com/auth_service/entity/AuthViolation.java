package com.auth_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "auth_violations")
@Getter
@Setter
public class AuthViolation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long violationId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private AuthUser user;

    private Long issueBy;
    private String type;
    private String severity;

    @Column(columnDefinition = "TEXT")
    private String reason;

    private String action;
    private Integer lockDurationHours;
    private Boolean isActive;
    private LocalDateTime effectiveAt;
    private LocalDateTime unlockAt;
    private LocalDateTime createAt;
}
