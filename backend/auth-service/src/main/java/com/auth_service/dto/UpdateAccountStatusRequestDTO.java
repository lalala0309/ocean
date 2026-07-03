package com.auth_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateAccountStatusRequestDTO {

    private String status;

    private Integer suspendDays;

    private String reason;

}