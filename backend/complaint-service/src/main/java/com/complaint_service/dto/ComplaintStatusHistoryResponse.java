package com.complaint_service.dto;

import com.complaint_service.enums.ComplaintStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ComplaintStatusHistoryResponse {

    private Long historyId;
    private Long complaintId;

    private ComplaintStatus oldStatus;
    private ComplaintStatus newStatus;

    private Long changedBy;
    private String note;
    private LocalDateTime changedAt;
}