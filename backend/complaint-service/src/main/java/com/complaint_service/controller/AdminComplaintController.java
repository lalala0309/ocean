package com.complaint_service.controller;

import com.complaint_service.dto.ComplaintResponse;
import com.complaint_service.dto.AdminComplaintDetailResponse;
import com.complaint_service.dto.AdminDecisionRequest;
import com.complaint_service.dto.AdminDecisionResponse;

import com.complaint_service.enums.ComplaintPriority;
import com.complaint_service.enums.ComplaintStatus;
import com.complaint_service.enums.ComplaintType;

import com.complaint_service.service.AdminComplaintService;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/admin/complaints")
public class AdminComplaintController {

    private final AdminComplaintService adminComplaintService;

    @GetMapping
    public List<ComplaintResponse> getAllComplaints(
            @RequestParam(required = false) ComplaintStatus status
    ) {
        return adminComplaintService.getAllComplaints(status);
    }

    @GetMapping("/{complaintId}")
    public AdminComplaintDetailResponse getComplaintDetail(
            @PathVariable Long complaintId
    ) {
        return adminComplaintService.getComplaintDetail(complaintId);
    }

    @PutMapping("/{complaintId}/decision")
    public AdminDecisionResponse decideComplaint(
            @PathVariable Long complaintId,
            @RequestBody AdminDecisionRequest request
    ) {
        return adminComplaintService.decideComplaint(
                complaintId,
                request
        );
    }
}