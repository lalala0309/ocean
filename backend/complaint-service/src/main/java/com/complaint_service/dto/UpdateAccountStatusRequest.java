package com.complaint_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateAccountStatusRequest {

    private String status;

    private Integer suspendDays;

    private String reason;
}