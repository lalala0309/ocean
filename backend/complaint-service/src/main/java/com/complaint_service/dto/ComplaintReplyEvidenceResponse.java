package com.complaint_service.dto;

import com.complaint_service.enums.EvidenceType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class ComplaintReplyEvidenceResponse {

    private Long evidenceId;
    private Long responseId;
    private Long complaintId;
    private EvidenceType evidenceType;
    private String fileUrl;
    private LocalDateTime uploadedAt;
}