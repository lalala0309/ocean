package com.complaint_service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class UpdateProviderStatusRequest {

    private String status;
}