package com.complaint_service.entity;

import com.complaint_service.enums.ReporterRole;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "complaint_provider_reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintProviderReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "report_id")
    private Long reportId;

    @Column(name = "complaint_id", nullable = false)
    private Long complaintId;

    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    @Column(name = "employee_id")
    private Long employeeId;

    @Column(name = "staff_user_id")
    private Long staffUserId;

    @Column(name = "report_content", nullable = false, columnDefinition = "TEXT")
    private String reportContent;

    @Column(name = "reported_by", nullable = false)
    private Long reportedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "reporter_role", nullable = false)
    private ReporterRole reporterRole;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}