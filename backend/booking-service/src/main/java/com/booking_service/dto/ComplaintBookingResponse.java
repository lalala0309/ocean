package com.booking_service.dto;

import lombok.Data;

@Data
public class ComplaintBookingResponse {

    private Boolean hasComplaint;

    private Long complaintId;
}