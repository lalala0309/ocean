package com.complaint_service.dto;

import com.complaint_service.enums.DecisionType;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminDecisionRequest {
    private DecisionType decision;
    private String decisionNote;
    private String accountStatus;
    private Integer suspendDays;

}