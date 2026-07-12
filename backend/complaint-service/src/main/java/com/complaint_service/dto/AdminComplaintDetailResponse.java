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
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminComplaintDetailResponse {

    private Long complaintId;
    private Long bookingId;

    private BookingInfoResponse booking;

    private Long customerId;
    private Long providerId;
    
    private Long employeeId;
    private Long staffUserId;

    private ComplaintType complaintType;
    private ComplaintPriority priority;
    private ComplaintStatus status;

    private String title;
    private String description;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;

    private AdminDecisionResponse adminDecision;

    private List<ComplaintEvidenceResponse> evidences;
    private List<ComplaintResponseResponse> replies;
    private List<ComplaintStatusHistoryResponse> histories;

    private PenaltyType penaltyType;
}