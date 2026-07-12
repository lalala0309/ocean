package com.complaint_service.service;

import com.common_security.jwt.JwtUser;

import com.complaint_service.client.ProviderClient;
import com.complaint_service.client.AuthClient;
import com.complaint_service.client.BookingClient;

import com.complaint_service.dto.ComplaintResponse;
import com.complaint_service.dto.AdminComplaintDetailResponse;
import com.complaint_service.dto.ComplaintEvidenceResponse;
import com.complaint_service.dto.ComplaintReplyEvidenceResponse;
import com.complaint_service.dto.ComplaintResponseResponse;
import com.complaint_service.dto.ComplaintStatusHistoryResponse;
import com.complaint_service.dto.AdminDecisionRequest;
import com.complaint_service.dto.AdminDecisionResponse;
import com.complaint_service.dto.ProviderProfileResponse;
import com.complaint_service.dto.UpdateAccountStatusRequest;
import com.complaint_service.dto.UserInfoResponse;
import com.complaint_service.dto.UpdateProviderStatusRequest;
import com.complaint_service.dto.BookingInfoResponse;

import com.complaint_service.entity.Complaint;
import com.complaint_service.entity.ComplaintEvidence;
import com.complaint_service.entity.ComplaintReplyEvidence;
import com.complaint_service.entity.ComplaintStatusHistory;
import com.complaint_service.entity.AdminDecision;
import com.complaint_service.entity.ComplaintPenalty;

import com.complaint_service.enums.ComplaintPriority;
import com.complaint_service.enums.ComplaintStatus;
import com.complaint_service.enums.ComplaintType;
import com.complaint_service.enums.DecisionType;
import com.complaint_service.enums.PenaltyType;

import com.complaint_service.repository.ComplaintRepository;
import com.complaint_service.repository.ComplaintEvidenceRepository;
import com.complaint_service.repository.ComplaintResponseRepository;
import com.complaint_service.repository.ComplaintReplyEvidenceRepository;
import com.complaint_service.repository.ComplaintStatusHistoryRepository;
import com.complaint_service.repository.AdminDecisionRepository;
import com.complaint_service.repository.ComplaintPenaltyRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ComplaintEvidenceRepository complaintEvidenceRepository;
    private final ComplaintResponseRepository complaintResponseRepository;
    private final ComplaintReplyEvidenceRepository complaintReplyEvidenceRepository;
    private final ComplaintStatusHistoryRepository complaintStatusHistoryRepository;
    private final AdminDecisionRepository adminDecisionRepository;
    private final ComplaintPenaltyRepository complaintPenaltyRepository;
    private final ProviderClient providerClient;
    private final AuthClient authClient;
    private final BookingClient bookingClient;
        
    @Transactional(readOnly = true)
    public List<ComplaintResponse> getAllComplaints(ComplaintStatus status) {

        List<Complaint> complaints;

        if (status != null) {
            complaints = complaintRepository.findByStatusOrderByCreatedAtDesc(status);
        } else {
            complaints = complaintRepository.findAllByOrderByCreatedAtDesc();
        }

        return complaints.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminComplaintDetailResponse getComplaintDetail(Long complaintId) {

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        BookingInfoResponse booking = null;
                try {
                booking = bookingClient.getBookingById(complaint.getBookingId());
                } catch (Exception e) {
                e.printStackTrace();
                }

        List<ComplaintEvidenceResponse> evidences =
                complaintEvidenceRepository.findByComplaintId(complaintId)
                        .stream()
                        .map(this::toEvidenceResponse)
                        .toList();

        List<ComplaintStatusHistoryResponse> histories =
                complaintStatusHistoryRepository.findByComplaintIdOrderByChangedAtAsc(complaintId)
                        .stream()
                        .map(this::toHistoryResponse)
                        .toList();

        List<ComplaintResponseResponse> replies =
                complaintResponseRepository
                        .findByComplaint_ComplaintIdOrderByCreatedAtAsc(complaintId)
                        .stream()
                        .map(reply -> {

                            List<ComplaintReplyEvidenceResponse> replyEvidences =
                                    complaintReplyEvidenceRepository
                                            .findByComplaintReply_ResponseIdOrderByUploadedAtAsc(reply.getResponseId())
                                            .stream()
                                            .map(this::toReplyEvidenceResponse)
                                            .toList();

                            return ComplaintResponseResponse.builder()
                                    .responseId(reply.getResponseId())
                                    .complaintId(reply.getComplaint().getComplaintId())
                                    .responderId(reply.getResponderId())
                                    .responderRole(reply.getResponderRole())
                                    .message(reply.getMessage())
                                    .createdAt(reply.getCreatedAt())
                                    .evidences(replyEvidences)
                                    .build();
                        })
                        .toList();

                AdminDecisionResponse adminDecision =
                        adminDecisionRepository.findByComplaintId(complaintId)
                                .map(this::toAdminDecisionResponse)
                                .orElse(null);

                PenaltyType penaltyType =
                        complaintPenaltyRepository.findTopByComplaintIdOrderByCreatedAtDesc(complaintId)
                                .map(ComplaintPenalty::getPenaltyType)
                                .orElse(null);

        System.out.println("Penalty Type = " + penaltyType);

        return AdminComplaintDetailResponse.builder()
                .complaintId(complaint.getComplaintId())
                .bookingId(complaint.getBookingId())
                .booking(booking)
                .customerId(complaint.getCustomerId())
                .providerId(complaint.getProviderId())
                .employeeId(complaint.getEmployeeId())
                .staffUserId(complaint.getStaffUserId())
                .complaintType(complaint.getComplaintType())
                .priority(complaint.getPriority())
                .status(complaint.getStatus())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .createdAt(complaint.getCreatedAt())
                .updatedAt(complaint.getUpdatedAt())
                .resolvedAt(complaint.getResolvedAt())
                .adminDecision(adminDecision)
                .penaltyType(penaltyType)
                .evidences(evidences)
                .replies(replies)
                .histories(histories)
                .build();
    }

    @Transactional
    public AdminDecisionResponse decideComplaint(
            Long complaintId,
            AdminDecisionRequest request) {

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        if (adminDecisionRepository.existsByComplaintId(complaintId)) {
                throw new RuntimeException("Khiếu nại này đã được xử lý.");
        }

        if (complaint.getStatus() != ComplaintStatus.UNDER_REVIEW) {
            throw new RuntimeException(
                    "Chỉ có thể ra quyết định khi khiếu nại đang ở trạng thái UNDER_REVIEW");
        }

        if (request.getDecision() != DecisionType.APPROVED_COMPLAINT
                && request.getDecision() != DecisionType.REJECTED_COMPLAINT) {

            throw new RuntimeException(
                    "Chỉ được phép APPROVED_COMPLAINT hoặc REJECTED_COMPLAINT ở bước này");
        }

        validateRequiredRepliesBeforeDecision(complaint);

        ProviderProfileResponse provider =
                providerClient.getProviderProfileById(
                        complaint.getProviderId());

        if (request.getAccountStatus() != null
                && !"ACTIVE".equalsIgnoreCase(request.getAccountStatus())) {

            UpdateAccountStatusRequest accountRequest =
                        new UpdateAccountStatusRequest();

            accountRequest.setStatus(request.getAccountStatus());
            accountRequest.setSuspendDays(request.getSuspendDays());
            accountRequest.setReason(request.getDecisionNote());

            authClient.updateAccountStatus(
                        provider.getUserId(),
                        accountRequest);

            providerClient.updateProviderStatus(
                        provider.getUserId(),
                        new UpdateProviderStatusRequest(request.getAccountStatus()));
        }

        JwtUser admin = getCurrentUser();

        AdminDecision adminDecision = AdminDecision.builder()
                .complaintId(complaintId)
                .adminId(admin.authId())
                .decision(request.getDecision())
                .decisionNote(request.getDecisionNote())
                .build();

System.out.println("============== ADMIN REQUEST ==============");
System.out.println("Decision = " + request.getDecision());
System.out.println("PenaltyType = " + request.getPenaltyType());
System.out.println("AccountStatus = " + request.getAccountStatus());
System.out.println("SuspendDays = " + request.getSuspendDays());
System.out.println("DecisionNote = " + request.getDecisionNote());
System.out.println("===========================================");

        AdminDecision savedDecision =
                adminDecisionRepository.save(adminDecision);


System.out.println("==============");
System.out.println("PenaltyType = " + request.getPenaltyType());
System.out.println("Decision = " + request.getDecision());
System.out.println("==============");

        System.out.println("Decision = " + request.getDecision());
        System.out.println("PenaltyType = " + request.getPenaltyType());

        if (request.getDecision() == DecisionType.APPROVED_COMPLAINT
                && request.getPenaltyType() != null) {

        System.out.println(">>> SAVE PENALTY <<<");

        ComplaintPenalty penalty = ComplaintPenalty.builder()
                .complaintId(complaintId)
                .providerId(complaint.getProviderId())
                .penaltyType(request.getPenaltyType())
                .penaltyReason(request.getDecisionNote())
                .penaltyScore(0)
                .startDate(LocalDateTime.now())
                .endDate(
                        request.getSuspendDays() != null
                                ? LocalDateTime.now().plusDays(request.getSuspendDays())
                                : null
                )
                .createdBy(admin.authId())
                .build();

        complaintPenaltyRepository.save(penalty);

        System.out.println(">>> SAVED <<<");
        }

        ComplaintStatus oldStatus = complaint.getStatus();

        ComplaintStatus newStatus =
                request.getDecision() == DecisionType.APPROVED_COMPLAINT
                        ? ComplaintStatus.RESOLVED
                        : ComplaintStatus.REJECTED;

        complaint.setStatus(newStatus);
        complaint.setResolvedAt(LocalDateTime.now());

        complaintRepository.save(complaint);

        ComplaintStatusHistory history = ComplaintStatusHistory.builder()
                .complaintId(complaintId)
                .oldStatus(oldStatus)
                .newStatus(complaint.getStatus())
                .changedBy(admin.authId())
                .note("Admin ra quyết định: " + request.getDecision())
                .build();

        complaintStatusHistoryRepository.save(history);

        return AdminDecisionResponse.builder()
                .decisionId(savedDecision.getDecisionId())
                .complaintId(savedDecision.getComplaintId())
                .adminId(savedDecision.getAdminId())
                .decision(savedDecision.getDecision())
                .decisionNote(savedDecision.getDecisionNote())
                .createdAt(savedDecision.getCreatedAt())
                .build();
    }

    private void validateRequiredRepliesBeforeDecision(Complaint complaint) {

        ProviderProfileResponse provider =
                providerClient.getProviderProfileById(complaint.getProviderId());

        if (provider == null || provider.getProviderType() == null) {
                throw new RuntimeException("Không xác định được loại nhà cung cấp");
        }

        boolean hasIndividualProviderReply =
                complaintResponseRepository.existsByComplaint_ComplaintIdAndResponderRole(
                        complaint.getComplaintId(),
                        "SERVICE_PROVIDER_INDIVIDUAL");

        boolean hasOrganizationProviderReply =
                complaintResponseRepository.existsByComplaint_ComplaintIdAndResponderRole(
                        complaint.getComplaintId(),
                        "SERVICE_PROVIDER_ORGANIZATION");

        boolean hasStaffReply =
                complaintResponseRepository.existsByComplaint_ComplaintIdAndResponderRole(
                        complaint.getComplaintId(),
                        "STAFF");

        if ("INDIVIDUAL".equalsIgnoreCase(provider.getProviderType())) {
                if (!hasIndividualProviderReply) {
                throw new RuntimeException(
                        "Nhà cung cấp cá nhân chưa gửi phản hồi, chưa thể ra quyết định");
                }
                return;
        }

        if ("ORGANIZATION".equalsIgnoreCase(provider.getProviderType())) {
                if (!hasStaffReply || !hasOrganizationProviderReply) {
                throw new RuntimeException(
                        "Cần đủ phản hồi từ nhân viên và nhà cung cấp tập thể trước khi ra quyết định");
                }
                return;
        }

        throw new RuntimeException("Loại nhà cung cấp không hợp lệ");
    }

    private ComplaintResponse toResponse(Complaint complaint) {

        UserInfoResponse customer = null;
        ProviderProfileResponse provider = null;

        try {
                customer = authClient.getUserInfoById(complaint.getCustomerId());
        } catch (Exception e) {
                e.printStackTrace();
        }

        try {
                provider = providerClient.getProviderProfileById(complaint.getProviderId());
        } catch (Exception e) {
                e.printStackTrace();
        }

        PenaltyType penaltyType =
                complaintPenaltyRepository.findTopByComplaintIdOrderByCreatedAtDesc(complaint.getComplaintId())
                        .map(ComplaintPenalty::getPenaltyType)
                        .orElse(null);

        return ComplaintResponse.builder()
                .complaintId(complaint.getComplaintId())
                .bookingId(complaint.getBookingId())
                .customerId(complaint.getCustomerId())
                .customerName(customer != null ? customer.getFullName() : null)
                .customerAvatarUrl(customer != null ? customer.getAvatarUrl() : null)

                .providerId(complaint.getProviderId())
                .providerName(provider != null ? provider.getShopName() : null)
                .complaintType(complaint.getComplaintType())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .status(complaint.getStatus())
                .priority(complaint.getPriority())
                .createdAt(complaint.getCreatedAt())
                .penaltyType(penaltyType)
                .build();
    }

    private ComplaintEvidenceResponse toEvidenceResponse(ComplaintEvidence evidence) {
        return ComplaintEvidenceResponse.builder()
                .evidenceId(evidence.getEvidenceId())
                .complaintId(evidence.getComplaintId())
                .evidenceType(evidence.getEvidenceType())
                .fileUrl(evidence.getFileUrl())
                .uploadedAt(evidence.getUploadedAt())
                .build();
    }

    private ComplaintReplyEvidenceResponse toReplyEvidenceResponse(ComplaintReplyEvidence evidence) {
        return ComplaintReplyEvidenceResponse.builder()
                .evidenceId(evidence.getEvidenceId())
                .responseId(evidence.getComplaintReply().getResponseId())
                .complaintId(evidence.getComplaintId())
                .evidenceType(evidence.getEvidenceType())
                .fileUrl(evidence.getFileUrl())
                .uploadedAt(evidence.getUploadedAt())
                .build();
    }

    private ComplaintStatusHistoryResponse toHistoryResponse(ComplaintStatusHistory history) {
        return ComplaintStatusHistoryResponse.builder()
                .historyId(history.getHistoryId())
                .complaintId(history.getComplaintId())
                .oldStatus(history.getOldStatus())
                .newStatus(history.getNewStatus())
                .changedBy(history.getChangedBy())
                .note(history.getNote())
                .changedAt(history.getChangedAt())
                .build();
    }

    private AdminDecisionResponse toAdminDecisionResponse(AdminDecision decision) {
        return AdminDecisionResponse.builder()
                .decisionId(decision.getDecisionId())
                .complaintId(decision.getComplaintId())
                .adminId(decision.getAdminId())
                .decision(decision.getDecision())
                .decisionNote(decision.getDecisionNote())
                .createdAt(decision.getCreatedAt())
                .build();
    }

    private JwtUser getCurrentUser() {
        Object principal = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getPrincipal();

        if (!(principal instanceof JwtUser jwtUser)) {
            throw new RuntimeException("Không xác định được người dùng đăng nhập");
        }

        return jwtUser;
    }
}