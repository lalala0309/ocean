package com.complaint_service.controller;

import com.complaint_service.dto.ComplaintEvidenceResponse;
import com.complaint_service.dto.ComplaintResponse;
import com.complaint_service.dto.CreateComplaintRequest;
import com.complaint_service.dto.CreateComplaintResponseRequest;
import com.complaint_service.dto.ComplaintResponseResponse;
import com.complaint_service.dto.ComplaintReplyEvidenceResponse;
import com.common_security.jwt.JwtUser;
import com.complaint_service.client.CustomerDeletionOperationClient;
import com.complaint_service.dto.ComplaintBookingCheckResponse;

import com.complaint_service.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.http.HttpStatus;
import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    private final CustomerDeletionOperationClient
            customerDeletionOperationClient;

    @Value("${ocean.deletion.internal-token}")
    private String accountDeletionInternalToken;


    // =========================
    // Sprint 1 - Customer tạo khiếu nại
    // =========================


    @PostMapping
    public ComplaintResponse createComplaint(
            @Valid @RequestBody CreateComplaintRequest request,
            Authentication authentication
    ) {
        if (authentication == null
                || !(authentication.getPrincipal() instanceof JwtUser user)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Bạn cần đăng nhập để tạo khiếu nại."
            );
        }

        if (!"CUSTOMER".equalsIgnoreCase(user.role())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chỉ CUSTOMER được tạo khiếu nại."
            );
        }

        Long customerId = user.authId();
        String operationId = UUID.randomUUID().toString();

        customerDeletionOperationClient.begin(
                operationId,
                customerId,
                accountDeletionInternalToken
        );

        try {
            return complaintService.createComplaint(request);
        } finally {
            customerDeletionOperationClient.finish(
                    operationId,
                    accountDeletionInternalToken
            );
        }
    }


    @PostMapping(value = "/{complaintId}/evidences", consumes = "multipart/form-data")
    public List<ComplaintEvidenceResponse> uploadEvidences(
            @PathVariable Long complaintId,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            @RequestPart(value = "file", required = false) MultipartFile file) {

        if ((files == null || files.isEmpty()) && file != null) {
            files = List.of(file);
        }

        return complaintService.uploadEvidences(complaintId, files);
    }

    // =========================
    // Sprint 2 - Customer theo dõi khiếu nại
    // =========================

    @GetMapping("/my")
    public List<ComplaintResponse> getMyComplaints(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return complaintService.getMyComplaints(page, size);
    }

    @GetMapping("/{complaintId}")
    public ComplaintResponse getComplaintDetail(
            @PathVariable Long complaintId) {

        return complaintService.getComplaintDetail(complaintId);
    }

    @PutMapping("/{complaintId}/cancel")
    public ComplaintResponse cancelComplaint(
            @PathVariable Long complaintId) {

        return complaintService.cancelComplaint(complaintId);
    }

    @GetMapping("/internal/booking/{bookingId}")
    public ComplaintBookingCheckResponse checkComplaintByBooking(
            @PathVariable Long bookingId) {

        return complaintService.checkComplaintByBooking(bookingId);
    }

    // =========================
    // Sprint 3.1 - Provider / Staff xem comlaint liên quan
    // =========================

    @GetMapping("/provider")
    public List<ComplaintResponse> getProviderComplaints(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return complaintService.getProviderComplaints(page, size);
    }

    @GetMapping("/staff")
    public List<ComplaintResponse> getStaffComplaints(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return complaintService.getStaffComplaints(page, size);
    }

    @GetMapping("/provider/penalty-count")
    public java.util.Map<String, Long> getMyPenaltyCount() {
        return complaintService.getMyPenaltyCount();
    }
    
    // =========================
    // Sprint 3.2 - Provider / Staff phản hồi khiếu nại
    // =========================

    @PostMapping("/{complaintId}/responses")
    public ComplaintResponseResponse createResponse(
            @PathVariable Long complaintId,
            @RequestBody CreateComplaintResponseRequest request) {

        return complaintService.createResponse(complaintId, request);
    }

    @PostMapping(
            value = "/{complaintId}/responses/{responseId}/evidences",
            consumes = "multipart/form-data"
    )
    public List<ComplaintReplyEvidenceResponse> uploadResponseEvidences(
            @PathVariable Long complaintId,
            @PathVariable Long responseId,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            @RequestPart(value = "file", required = false) MultipartFile file) {

        if ((files == null || files.isEmpty()) && file != null) {
            files = List.of(file);
        }

        return complaintService.uploadResponseEvidences(complaintId, responseId, files);
    }
}