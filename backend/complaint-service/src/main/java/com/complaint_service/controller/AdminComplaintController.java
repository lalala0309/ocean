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

import com.common_security.jwt.JwtUser;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/admin/complaints")
public class AdminComplaintController {

    private final AdminComplaintService adminComplaintService;

    @GetMapping
    public List<ComplaintResponse> getAllComplaints(
            @RequestParam(required = false) ComplaintStatus status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        return adminComplaintService.getAllComplaints(status, page, size);
    }

    @GetMapping("/page")
    public Map<String, Object> getComplaintsPage(
            @RequestParam(required = false) List<ComplaintStatus> statuses,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) List<Long> customerIds,
            @RequestParam(required = false) List<Long> providerIds,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication
    ) {
        if (authentication == null
                || !(authentication.getPrincipal() instanceof JwtUser user)
                || !"ADMIN".equalsIgnoreCase(user.role())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chỉ ADMIN được xem danh sách này."
            );
        }

        return adminComplaintService.getComplaintsPage(
                statuses, keyword, customerIds, providerIds, page, size);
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