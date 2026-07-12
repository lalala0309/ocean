package com.complaint_service.dto;

import com.complaint_service.enums.ComplaintPriority;
import com.complaint_service.enums.ComplaintStatus;
import com.complaint_service.enums.ComplaintType;
import com.complaint_service.enums.PenaltyType;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintResponse {

    private Long complaintId;

    private Long bookingId;

    private Long customerId;
    private String customerName;
    private String customerAvatarUrl;

    private Long providerId;
    private String providerName;
    private String providerAvatarUrl;

    private ComplaintType complaintType;

    private String title;

    private String description;

    private ComplaintStatus status;

    private ComplaintPriority priority;

    private LocalDateTime createdAt;

    private List<ComplaintEvidenceResponse> evidences;

    private List<ComplaintResponseResponse> responses;

    private PenaltyType penaltyType;
}