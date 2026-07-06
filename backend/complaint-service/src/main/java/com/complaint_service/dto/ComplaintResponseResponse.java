package com.complaint_service.dto;

import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ComplaintResponseResponse {

    private Long responseId;
    private Long complaintId;
    private Long responderId;
    private String responderRole;
    private String message;
    private LocalDateTime createdAt;

    private List<ComplaintReplyEvidenceResponse> evidences;
}