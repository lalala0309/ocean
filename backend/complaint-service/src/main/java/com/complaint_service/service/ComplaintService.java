package com.complaint_service.service;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.common_security.jwt.JwtUser;
import com.complaint_service.client.AuthClient;
import com.complaint_service.client.BookingClient;
import com.complaint_service.client.ProviderClient;
import com.complaint_service.dto.BookingInfoResponse;
import com.complaint_service.dto.ComplaintBookingCheckResponse;
import com.complaint_service.dto.ComplaintEvidenceResponse;
import com.complaint_service.dto.ComplaintReplyEvidenceResponse;
import com.complaint_service.dto.ComplaintResponse;
import com.complaint_service.dto.ComplaintResponseResponse;
import com.complaint_service.dto.CreateComplaintRequest;
import com.complaint_service.dto.CreateComplaintResponseRequest;
import com.complaint_service.dto.ProviderProfileResponse;
import com.complaint_service.dto.UserInfoResponse;
import com.complaint_service.entity.Complaint;
import com.complaint_service.entity.ComplaintEvidence;
import com.complaint_service.entity.ComplaintReply;
import com.complaint_service.entity.ComplaintReplyEvidence;
import com.complaint_service.entity.ComplaintStatusHistory;
import com.complaint_service.enums.ComplaintStatus;
import com.complaint_service.enums.EvidenceType;
import com.complaint_service.repository.ComplaintEvidenceRepository;
import com.complaint_service.repository.ComplaintReplyEvidenceRepository;
import com.complaint_service.repository.ComplaintRepository;
import com.complaint_service.repository.ComplaintResponseRepository;
import com.complaint_service.repository.ComplaintStatusHistoryRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ComplaintEvidenceRepository complaintEvidenceRepository;
    private final ComplaintStatusHistoryRepository complaintStatusHistoryRepository;
    private final ComplaintResponseRepository complaintResponseRepository;
    private final ComplaintReplyEvidenceRepository complaintReplyEvidenceRepository;
    private final BookingClient bookingClient;
    private final ProviderClient providerClient;
    private final AuthClient authClient;
    private static final long COMPLAINT_LIMIT_HOURS = 48;
    private final ComplaintNotificationOutboxService complaintNotificationOutboxService;
    @Value("${app.upload.complaint-dir:uploads/complaints}")
    private String complaintUploadDir;

    @Transactional
    public ComplaintResponse createComplaint(CreateComplaintRequest request) {

        JwtUser jwtUser = getCurrentUser();

        Long customerId = jwtUser.authId();

        BookingInfoResponse booking = bookingClient.getBookingById(request.getBookingId());

        validateCreateComplaint(request, booking, customerId);

        Complaint complaint = Complaint.builder()
                .bookingId(booking.getBookingId())
                .customerId(customerId)
                .providerId(booking.getProviderId())
                .employeeId(booking.getEmployeeId())
                .staffUserId(booking.getStaffUserId())
                .complaintType(request.getComplaintType())
                .priority(request.getPriority())
                .status(ComplaintStatus.PENDING)
                .title(request.getTitle())
                .description(request.getDescription())
                .build();

        Complaint savedComplaint = complaintRepository.save(complaint);

        ComplaintStatusHistory history = ComplaintStatusHistory.builder()
                .complaintId(savedComplaint.getComplaintId())
                .oldStatus(null)
                .newStatus(ComplaintStatus.PENDING)
                .changedBy(customerId)
                .note("Khách hàng tạo khiếu nại")
                .build();

        complaintStatusHistoryRepository.save(history);
        complaintNotificationOutboxService.enqueue(
            savedComplaint,
            "COMPLAINT_RECEIVED",
            "complaint-" + savedComplaint.getComplaintId() + "-received",
            java.util.Map.of()
        );

        notifyProviderAndStaffNewComplaint(savedComplaint);

        return toResponse(savedComplaint);
    }

    /** Báo provider và nhân viên thực hiện đơn khi có khiếu nại mới. */
    private void notifyProviderAndStaffNewComplaint(Complaint complaint) {

        Long providerUserId = null;

        try {
            ProviderProfileResponse provider =
                    providerClient.getProviderProfileById(
                            complaint.getProviderId());

            providerUserId = provider == null ? null : provider.getUserId();

        } catch (Exception exception) {
            System.err.println(
                    "Không lấy được userId provider để báo khiếu nại: "
                            + exception.getMessage());
        }

        java.util.Map<String, Object> extra = java.util.Map.of(
                "complaintType",
                complaint.getComplaintType() != null
                        ? complaint.getComplaintType().name()
                        : ""
        );

        if (providerUserId != null) {
            complaintNotificationOutboxService.enqueueForRecipient(
                    complaint,
                    providerUserId,
                    "PROVIDER_COMPLAINT_NEW",
                    "complaint-" + complaint.getComplaintId() + "-provider-new",
                    extra
            );
        }

        Long staffUserId = complaint.getStaffUserId();

        if (staffUserId != null && !staffUserId.equals(providerUserId)) {
            complaintNotificationOutboxService.enqueueForRecipient(
                    complaint,
                    staffUserId,
                    "PROVIDER_STAFF_COMPLAINT_NEW",
                    "complaint-" + complaint.getComplaintId() + "-staff-new",
                    extra
            );
        }
    }

    @Transactional
    public List<ComplaintEvidenceResponse> uploadEvidences(
            Long complaintId,
            List<MultipartFile> files) {

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        JwtUser jwtUser = getCurrentUser();

        Long customerId = jwtUser.authId();

        if (!complaint.getCustomerId().equals(customerId)) {
            throw new RuntimeException(
                    "Bạn không có quyền upload minh chứng cho khiếu nại này");
        }

        if (files == null || files.isEmpty()) {
            throw new RuntimeException("Vui lòng chọn ít nhất một file minh chứng");
        }

        List<ComplaintEvidenceResponse> responses = new ArrayList<>();

        String uploadDirPath = Path.of(
                complaintUploadDir,
                String.valueOf(complaintId)).toString();
        File uploadDir = new File(uploadDirPath);

        if (!uploadDir.exists()) {
            uploadDir.mkdirs();
        }

        for (MultipartFile file : files) {
            if (file.isEmpty()) {
                continue;
            }

            validateFile(file);

            EvidenceType evidenceType = detectEvidenceType(file.getContentType());

            String originalFilename = file.getOriginalFilename();

            String extension = "";

            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }

            String safeFilename = UUID.randomUUID() + extension;

            Path destinationPath = Path.of(uploadDirPath, safeFilename);

            try {
                Files.copy(
                        file.getInputStream(),
                        destinationPath,
                        StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                e.printStackTrace();
                throw new RuntimeException("Upload file thất bại: " + originalFilename);
            }

            String fileUrl = "/uploads/complaints/" + complaintId + "/" + safeFilename;

            ComplaintEvidence evidence = ComplaintEvidence.builder()
                    .complaintId(complaint.getComplaintId())
                    .evidenceType(evidenceType)
                    .fileUrl(fileUrl)
                    .build();

            ComplaintEvidence saved = complaintEvidenceRepository.save(evidence);

            responses.add(toEvidenceResponse(saved));
        }

        return responses;
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getMyComplaints() {

        JwtUser jwtUser = getCurrentUser();
        Long customerId = jwtUser.authId();

        return complaintRepository
                .findByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getProviderComplaints() {

        JwtUser jwtUser = getCurrentUser();
        Long providerUserId = jwtUser.authId();

        ProviderProfileResponse providerProfile = providerClient.getProviderProfileByUserId(providerUserId);

        if (providerProfile == null || providerProfile.getProfileId() == null) {
            throw new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp");
        }

        Long providerProfileId = providerProfile.getProfileId();

        return complaintRepository
                .findByProviderIdAndStatusNotOrderByCreatedAtDesc(
                        providerProfileId,
                        ComplaintStatus.CANCELLED)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getStaffComplaints() {

        JwtUser jwtUser = getCurrentUser();
        Long staffUserId = jwtUser.authId();

        return complaintRepository
                .findByStaffUserIdAndStatusNotOrderByCreatedAtDesc(
                        staffUserId,
                        ComplaintStatus.CANCELLED)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getComplaintDetail(Long complaintId) {

        JwtUser jwtUser = getCurrentUser();
        Long customerId = jwtUser.authId();

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        if (!complaint.getCustomerId().equals(customerId)) {
            throw new RuntimeException("Bạn không có quyền xem khiếu nại này");
        }

        return toResponse(complaint);
    }

    @Transactional
    public ComplaintResponse cancelComplaint(Long complaintId) {

        JwtUser jwtUser = getCurrentUser();
        Long customerId = jwtUser.authId();

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        if (!complaint.getCustomerId().equals(customerId)) {
            throw new RuntimeException("Bạn không có quyền hủy khiếu nại này");
        }

        if (complaint.getStatus() != ComplaintStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể hủy khiếu nại khi còn đang chờ xử lý");
        }

        ComplaintStatus oldStatus = complaint.getStatus();

        complaint.setStatus(ComplaintStatus.CANCELLED);

        Complaint savedComplaint = complaintRepository.save(complaint);

        ComplaintStatusHistory history = ComplaintStatusHistory.builder()
                .complaintId(savedComplaint.getComplaintId())
                .oldStatus(oldStatus)
                .newStatus(ComplaintStatus.CANCELLED)
                .changedBy(customerId)
                .note("Khách hàng hủy khiếu nại")
                .build();

        complaintStatusHistoryRepository.save(history);

        return toResponse(savedComplaint);
    }

    @Transactional(readOnly = true)
    public ComplaintBookingCheckResponse checkComplaintByBooking(Long bookingId) {

        return complaintRepository.findByBookingId(bookingId)
                .map(complaint -> ComplaintBookingCheckResponse.builder()
                        .hasComplaint(true)
                        .complaintId(complaint.getComplaintId())
                        .build())
                .orElse(
                        ComplaintBookingCheckResponse.builder()
                                .hasComplaint(false)
                                .complaintId(null)
                                .build());
    }

    @Transactional
    public ComplaintResponseResponse createResponse(
            Long complaintId,
            CreateComplaintResponseRequest request) {

        JwtUser jwtUser = getCurrentUser();

        Long responderId = jwtUser.authId();
        String responderRole = jwtUser.role();

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        if (
            complaint.getStatus() == ComplaintStatus.CANCELLED ||
            complaint.getStatus() == ComplaintStatus.RESOLVED ||
            complaint.getStatus() == ComplaintStatus.REJECTED ||
            complaint.getStatus() == ComplaintStatus.CLOSED
        ) {
            throw new RuntimeException(
                "Không thể phản hồi khiếu nại đã kết thúc"
            );
        }

        validateResponderCanReply(complaint, responderId, responderRole);

        ComplaintReply response = ComplaintReply.builder()
                .complaint(complaint)
                .responderId(responderId)
                .responderRole(responderRole)
                .message(request.getMessage())
                .build();

        ComplaintReply savedResponse = complaintResponseRepository.save(response);

        ComplaintStatus oldStatus = complaint.getStatus();

        complaint.setStatus(ComplaintStatus.UNDER_REVIEW);

        Complaint savedComplaint = complaintRepository.save(complaint);

        ComplaintStatusHistory history = ComplaintStatusHistory.builder()
                .complaintId(savedComplaint.getComplaintId())
                .oldStatus(oldStatus)
                .newStatus(ComplaintStatus.UNDER_REVIEW)
                .changedBy(responderId)
                .note("Provider/Staff gửi phản hồi khiếu nại")
                .build();

        complaintStatusHistoryRepository.save(history);
        complaintNotificationOutboxService.enqueue(
            savedComplaint,
            "COMPLAINT_RESPONDED",
            "complaint-response-" + savedResponse.getResponseId(),
            java.util.Map.of(
                "responseId", savedResponse.getResponseId(),
                "responderRole", savedResponse.getResponderRole()
            )
        );

        return ComplaintResponseResponse.builder()
                .responseId(savedResponse.getResponseId())
                .complaintId(savedComplaint.getComplaintId())
                .responderId(savedResponse.getResponderId())
                .responderRole(savedResponse.getResponderRole())
                .message(savedResponse.getMessage())
                .createdAt(savedResponse.getCreatedAt())
                .build();
    }

    @Transactional
    public List<ComplaintReplyEvidenceResponse> uploadResponseEvidences(
            Long complaintId,
            Long responseId,
            List<MultipartFile> files) {

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy khiếu nại"));

        ComplaintReply reply = complaintResponseRepository.findById(responseId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phản hồi"));

        if (!reply.getComplaint().getComplaintId().equals(complaint.getComplaintId())) {
            throw new RuntimeException("Phản hồi không thuộc khiếu nại này");
        }

        if (files == null || files.isEmpty()) {
            throw new RuntimeException("Vui lòng chọn ít nhất một file minh chứng");
        }

        List<ComplaintReplyEvidenceResponse> responses = new ArrayList<>();

        String uploadDirPath = Path.of(
                complaintUploadDir,
                String.valueOf(complaintId),
                "responses",
                String.valueOf(responseId)).toString();
        File uploadDir = new File(uploadDirPath);

        if (!uploadDir.exists()) {
            uploadDir.mkdirs();
        }

        for (MultipartFile file : files) {
            if (file.isEmpty()) {
                continue;
            }

            validateFile(file);

            EvidenceType evidenceType = detectEvidenceType(file.getContentType());

            String originalFilename = file.getOriginalFilename();

            String extension = "";

            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }

            String safeFilename = UUID.randomUUID() + extension;

            Path destinationPath = Path.of(uploadDirPath, safeFilename);

            try {
                Files.copy(
                        file.getInputStream(),
                        destinationPath,
                        StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                throw new RuntimeException("Upload file thất bại: " + originalFilename);
            }

            String fileUrl = "/uploads/complaints/"
                    + complaintId
                    + "/responses/"
                    + responseId
                    + "/"
                    + safeFilename;

            ComplaintReplyEvidence evidence = ComplaintReplyEvidence.builder()
                    .complaintReply(reply)
                    .complaintId(complaintId)
                    .evidenceType(evidenceType)
                    .fileUrl(fileUrl)
                    .build();

            ComplaintReplyEvidence saved = complaintReplyEvidenceRepository.save(evidence);

            responses.add(toReplyEvidenceResponse(saved));
        }

        return responses;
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

    private void validateResponderCanReply(
            Complaint complaint,
            Long responderId,
            String responderRole) {

        boolean isStaff = "STAFF".equalsIgnoreCase(responderRole);
        boolean isIndividualProvider = "SERVICE_PROVIDER_INDIVIDUAL".equalsIgnoreCase(responderRole);
        boolean isOrganizationProvider = "SERVICE_PROVIDER_ORGANIZATION".equalsIgnoreCase(responderRole);

        if (!isStaff && !isIndividualProvider && !isOrganizationProvider) {
            throw new RuntimeException("Bạn không có quyền phản hồi khiếu nại này");
        }

        if (isStaff) {
            validateStaffReply(complaint, responderId, responderRole);
            return;
        }

        validateProviderReply(complaint, responderId, responderRole);
    }

    private void validateStaffReply(
            Complaint complaint,
            Long responderId,
            String responderRole) {

        if (!responderId.equals(complaint.getStaffUserId())) {
            throw new RuntimeException("Bạn không phải nhân viên được giao trong booking này");
        }

        ProviderProfileResponse provider = providerClient.getProviderProfileById(
                complaint.getProviderId());

        if (provider == null || provider.getProviderType() == null) {
            throw new RuntimeException("Không xác định được loại nhà cung cấp");
        }

        if (!"ORGANIZATION".equalsIgnoreCase(provider.getProviderType())) {
            throw new RuntimeException(
                    "Chỉ nhân viên của nhà cung cấp tập thể mới được phản hồi");
        }

        boolean replied = complaintResponseRepository
                .existsByComplaint_ComplaintIdAndResponderRole(
                        complaint.getComplaintId(),
                        responderRole);

        if (replied) {
            throw new RuntimeException("Nhân viên đã gửi phản hồi cho khiếu nại này");
        }
    }

    private void validateProviderReply(
            Complaint complaint,
            Long responderId,
            String responderRole) {

        ProviderProfileResponse provider = providerClient.getProviderProfileByUserId(responderId);

        if (provider == null || provider.getProfileId() == null) {
            throw new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp");
        }

        if (!provider.getProfileId().equals(complaint.getProviderId())) {
            throw new RuntimeException("Bạn không phải nhà cung cấp của booking này");
        }

        if (provider.getProviderType() == null) {
            throw new RuntimeException("Không xác định được loại nhà cung cấp");
        }

        if ("INDIVIDUAL".equalsIgnoreCase(provider.getProviderType())
                && !"SERVICE_PROVIDER_INDIVIDUAL".equalsIgnoreCase(responderRole)) {
            throw new RuntimeException("Chỉ nhà cung cấp cá nhân được phản hồi khiếu nại này");
        }

        if ("ORGANIZATION".equalsIgnoreCase(provider.getProviderType())
                && !"SERVICE_PROVIDER_ORGANIZATION".equalsIgnoreCase(responderRole)) {
            throw new RuntimeException("Chỉ nhà cung cấp tập thể được phản hồi khiếu nại này");
        }

        boolean replied = complaintResponseRepository
                .existsByComplaint_ComplaintIdAndResponderRole(
                        complaint.getComplaintId(),
                        responderRole);

        if (replied) {
            throw new RuntimeException("Nhà cung cấp đã gửi phản hồi cho khiếu nại này");
        }
    }

    private void validateCreateComplaint(
            CreateComplaintRequest request,
            BookingInfoResponse booking,
            Long customerId) {

        if (booking == null) {
            throw new RuntimeException("Booking không tồn tại");
        }

        if (!customerId.equals(booking.getCustomerId())) {
            throw new RuntimeException("Bạn không có quyền khiếu nại booking này");
        }

        if (!"COMPLETED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Chỉ được khiếu nại đơn đã hoàn thành");
        }

        if (booking.getCompletedAt() == null) {
            throw new RuntimeException("Không xác định được thời điểm hoàn thành dịch vụ");
        }

        if (booking.getCompletedAt()
                .plusHours(COMPLAINT_LIMIT_HOURS)
                .isBefore(LocalDateTime.now())) {

            throw new RuntimeException(
                    "Chỉ được khiếu nại trong vòng 48 giờ sau khi dịch vụ hoàn thành");
        }

        if (complaintRepository.existsByBookingId(request.getBookingId())) {
            throw new RuntimeException("Booking này đã có khiếu nại");
        }
    }

    private ComplaintResponse toResponse(Complaint complaint) {

        List<ComplaintEvidenceResponse> evidences = complaintEvidenceRepository
                .findByComplaintId(complaint.getComplaintId())
                .stream()
                .map(this::toEvidenceResponse)
                .toList();

        List<ComplaintResponseResponse> responses = complaintResponseRepository
                .findByComplaint_ComplaintIdOrderByCreatedAtAsc(complaint.getComplaintId())
                .stream()
                .map(reply -> {

                    List<ComplaintReplyEvidenceResponse> replyEvidences = complaintReplyEvidenceRepository
                            .findByComplaintReply_ResponseIdOrderByUploadedAtAsc(
                                    reply.getResponseId())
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

        UserInfoResponse customer = null;

        try {
            customer = authClient.getUserInfoById(complaint.getCustomerId());
            System.out.println("CUSTOMER NAME = " + customer.getFullName());
            System.out.println("CUSTOMER AVATAR = " + customer.getAvatarUrl());
        } catch (Exception e) {
            e.printStackTrace();
            customer = null;
        }

        return ComplaintResponse.builder()
                .complaintId(complaint.getComplaintId())
                .bookingId(complaint.getBookingId())

                .customerId(complaint.getCustomerId())
                .customerName(
                        customer != null && customer.getFullName() != null
                                ? customer.getFullName()
                                : "Khách hàng #" + complaint.getCustomerId())
                .customerAvatarUrl(
                        customer != null
                                ? customer.getAvatarUrl()
                                : null)

                .providerId(complaint.getProviderId())

                .complaintType(complaint.getComplaintType())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .status(complaint.getStatus())
                .priority(complaint.getPriority())
                .createdAt(complaint.getCreatedAt())
                .evidences(evidences)
                .responses(responses)
                .build();
    }

    private EvidenceType detectEvidenceType(String contentType) {
        if (contentType == null) {
            return EvidenceType.DOCUMENT;
        }

        if (contentType.startsWith("image/")) {
            return EvidenceType.IMAGE;
        }

        if (contentType.startsWith("video/")) {
            return EvidenceType.VIDEO;
        }

        return EvidenceType.DOCUMENT;
    }

    private void validateFile(MultipartFile file) {

        String contentType = file.getContentType();

        if (contentType == null) {
            throw new RuntimeException("Không xác định được loại file");
        }

        List<String> allowedTypes = List.of(
                "image/jpeg",
                "image/png",
                "image/webp",
                "image/jpg",
                "video/mp4",
                "application/pdf");

        if (!allowedTypes.contains(contentType)) {
            throw new RuntimeException(
                    "Chỉ hỗ trợ JPG, PNG, WEBP, MP4 hoặc PDF");
        }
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
}
