package com.complaint_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ComplaintBookingCheckResponse {

    private Boolean hasComplaint;

    private Long complaintId;
}