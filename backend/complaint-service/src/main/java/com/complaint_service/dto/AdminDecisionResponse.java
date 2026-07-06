package com.complaint_service.dto;

import com.complaint_service.enums.DecisionType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class AdminDecisionResponse {
    private Long decisionId;
    private Long complaintId;
    private Long adminId;
    private DecisionType decision;
    private String decisionNote;
    private LocalDateTime createdAt;
}