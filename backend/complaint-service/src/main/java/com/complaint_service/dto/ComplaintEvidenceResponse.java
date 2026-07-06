package com.complaint_service.dto;

import com.complaint_service.enums.EvidenceType;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintEvidenceResponse {

    private Long evidenceId;
    private Long complaintId;
    private EvidenceType evidenceType;
    private String fileUrl;
    private LocalDateTime uploadedAt;
}