package com.provider_service.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.CreateEmployeeLeaveRequestDTO;
import com.provider_service.dto.EmployeeLeaveRequestResponseDTO;
import com.provider_service.dto.ReviewEmployeeLeaveRequestDTO;
import com.provider_service.entity.EmployeeLeaveRequest;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.EmployeeLeaveRequestRepository;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmployeeLeaveRequestService {

    private final EmployeeLeaveRequestRepository leaveRequestRepository;
    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final AuthClient authClient;
    private final LeaveNotificationService leaveNotificationService;

    // =========================================================
    // 1. NHÂN VIÊN GỬI YÊU CẦU NGHỈ
    // =========================================================
    @Transactional
    public EmployeeLeaveRequestResponseDTO createLeaveRequest(
            Long userId,
            CreateEmployeeLeaveRequestDTO request) {

        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(userId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Tài khoản nhân viên đang bị khóa hoặc không tồn tại"));

        validateBasicRequest(request);

        LocalDateTime startDateTime;
        LocalDateTime endDateTime;

        String leaveType = request.getLeaveType().trim().toUpperCase();

        // =====================================================
        // NGHỈ CẢ NGÀY
        // =====================================================
        if ("FULL_DAY".equals(leaveType)) {

            if (request.getStartDate() == null) {
                throw new RuntimeException(
                        "Vui lòng chọn ngày bắt đầu nghỉ");
            }

            LocalDate startDate = request.getStartDate();

            // Nếu frontend không truyền endDate thì hiểu là nghỉ 1 ngày
            LocalDate endDate = request.getEndDate() != null
                    ? request.getEndDate()
                    : startDate;

            if (endDate.isBefore(startDate)) {
                throw new RuntimeException(
                        "Ngày kết thúc không được trước ngày bắt đầu");
            }

            if (!startDate.isAfter(LocalDate.now())) {
                throw new RuntimeException(
                        "Yêu cầu nghỉ cả ngày phải bắt đầu từ ngày mai trở đi");
            }

            startDateTime = startDate.atStartOfDay();

            endDateTime = endDate.atTime(
                    LocalTime.MAX);

        }

        // =====================================================
        // NGHỈ THEO GIỜ
        // =====================================================
        else if ("HOURLY".equals(leaveType)) {

            if (request.getLeaveDate() == null) {
                throw new RuntimeException(
                        "Vui lòng chọn ngày nghỉ");
            }

            if (request.getStartTime() == null
                    || request.getEndTime() == null) {
                throw new RuntimeException(
                        "Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc");
            }

            startDateTime = LocalDateTime.of(
                    request.getLeaveDate(),
                    request.getStartTime());

            endDateTime = LocalDateTime.of(
                    request.getLeaveDate(),
                    request.getEndTime());

            if (!endDateTime.isAfter(startDateTime)) {
                throw new RuntimeException(
                        "Giờ kết thúc phải sau giờ bắt đầu");
            }

            if (startDateTime.isBefore(LocalDateTime.now())) {
                throw new RuntimeException(
                        "Thời gian bắt đầu nghỉ không được trước thời điểm hiện tại");
            }

        } else {
            throw new RuntimeException(
                    "Loại nghỉ không hợp lệ");
        }

        // =====================================================
        // KIỂM TRA YÊU CẦU NGHỈ BỊ TRÙNG
        // =====================================================
        boolean overlapping =
                leaveRequestRepository.existsOverlappingLeaveRequest(
                        employee.getEmployeeId(),
                        startDateTime,
                        endDateTime);

        if (overlapping) {
            throw new RuntimeException(
                    "Bạn đã có yêu cầu nghỉ trùng với khoảng thời gian này");
        }

        // =====================================================
        // TẠO ĐƠN
        // =====================================================
        EmployeeLeaveRequest leaveRequest =
                EmployeeLeaveRequest.builder()
                        .employee(employee)
                        .leaveType(leaveType)
                        .startDateTime(startDateTime)
                        .endDateTime(endDateTime)
                        .reason(request.getReason().trim())
                        .status("PENDING")
                        .build();

        EmployeeLeaveRequest saved =
                leaveRequestRepository.save(leaveRequest);

        leaveNotificationService.notifyProviderNewRequest(saved);

        return toResponseDTO(saved);
    }

    // =========================================================
    // 2. NHÂN VIÊN XEM CÁC ĐƠN NGHỈ CỦA MÌNH
    // =========================================================
    public List<EmployeeLeaveRequestResponseDTO> getMyLeaveRequests(
            Long userId) {

        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(userId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Tài khoản nhân viên đang bị khóa hoặc không tồn tại"));

        Map<Long, String> avatarCache = new HashMap<>();

        return leaveRequestRepository
                .findByEmployeeIdWithEmployee(
                        employee.getEmployeeId())
                .stream()
                .map(request -> toResponseDTO(request, avatarCache))
                .toList();
    }

    // =========================================================
    // 3. NHÂN VIÊN HỦY YÊU CẦU NGHỈ
    // =========================================================
    @Transactional
        public EmployeeLeaveRequestResponseDTO cancelLeaveRequest(
                Long userId,
                Long leaveRequestId) {

        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(userId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Tài khoản nhân viên đang bị khóa hoặc không tồn tại"));

        EmployeeLeaveRequest leaveRequest = leaveRequestRepository
                .findById(leaveRequestId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Không tìm thấy yêu cầu nghỉ"));

        if (!leaveRequest.getEmployee()
                .getEmployeeId()
                .equals(employee.getEmployeeId())) {

                throw new RuntimeException(
                        "Bạn không có quyền hủy yêu cầu nghỉ này");
        }

        if (!"PENDING".equals(leaveRequest.getStatus())) {
                throw new RuntimeException(
                        "Chỉ có thể hủy yêu cầu đang chờ duyệt");
        }

        leaveRequest.setStatus("CANCELLED");

        EmployeeLeaveRequest saved =
                leaveRequestRepository.save(leaveRequest);

        return toResponseDTO(saved);
    }

    // =========================================================
    // 3. PROVIDER XEM DANH SÁCH YÊU CẦU NGHỈ
    // =========================================================
    public List<EmployeeLeaveRequestResponseDTO> getProviderLeaveRequests(
            Long providerUserId) {

        ProviderProfile provider = providerProfileRepository
                .findByUserId(providerUserId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Không tìm thấy hồ sơ nhà cung cấp"));

        Map<Long, String> avatarCache = new HashMap<>();

        return leaveRequestRepository
                .findByProviderIdWithEmployee(
                        provider.getProfileId())
                .stream()
                .map(request -> toResponseDTO(request, avatarCache))
                .toList();
    }

    // =========================================================
    // 4. PROVIDER DUYỆT / TỪ CHỐI
    // =========================================================
    @Transactional
    public EmployeeLeaveRequestResponseDTO reviewLeaveRequest(
            Long providerUserId,
            Long leaveRequestId,
            ReviewEmployeeLeaveRequestDTO request) {

        ProviderProfile provider = providerProfileRepository
                .findByUserId(providerUserId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Không tìm thấy hồ sơ nhà cung cấp"));

        EmployeeLeaveRequest leaveRequest =
                leaveRequestRepository.findById(leaveRequestId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Không tìm thấy yêu cầu nghỉ"));

        // Không cho provider khác duyệt đơn
        Long requestProviderId =
                leaveRequest.getEmployee()
                        .getProvider()
                        .getProfileId();

        if (!provider.getProfileId()
                .equals(requestProviderId)) {
            throw new RuntimeException(
                    "Bạn không có quyền xử lý yêu cầu nghỉ này");
        }

        // Chỉ xử lý đơn đang chờ
        if (!"PENDING".equals(
                leaveRequest.getStatus())) {
            throw new RuntimeException(
                    "Yêu cầu nghỉ này đã được xử lý");
        }

        if (leaveRequest.getEndDateTime()
                .isBefore(LocalDateTime.now())) {

            throw new RuntimeException(
                    "Yêu cầu nghỉ đã hết thời gian hiệu lực");
        }

        if (request.getStatus() == null
                || request.getStatus().isBlank()) {
            throw new RuntimeException(
                    "Vui lòng chọn trạng thái xử lý");
        }

        String newStatus =
                request.getStatus()
                        .trim()
                        .toUpperCase();

        if (!"APPROVED".equals(newStatus)
                && !"REJECTED".equals(newStatus)) {
            throw new RuntimeException(
                    "Trạng thái xử lý không hợp lệ");
        }

        leaveRequest.setStatus(newStatus);

        leaveRequest.setReviewNote(
                request.getReviewNote());

        leaveRequest.setReviewedAt(
                LocalDateTime.now());

        EmployeeLeaveRequest saved =
                leaveRequestRepository.save(leaveRequest);

        leaveNotificationService.notifyEmployeeReviewed(saved);

        return toResponseDTO(saved);
    }

    // =========================================================
    // VALIDATE DỮ LIỆU CƠ BẢN
    // =========================================================
    private void validateBasicRequest(
            CreateEmployeeLeaveRequestDTO request) {

        if (request == null) {
            throw new RuntimeException(
                    "Dữ liệu yêu cầu nghỉ không hợp lệ");
        }

        if (request.getLeaveType() == null
                || request.getLeaveType().isBlank()) {
            throw new RuntimeException(
                    "Vui lòng chọn loại nghỉ");
        }

        if (request.getReason() == null
                || request.getReason().isBlank()) {
            throw new RuntimeException(
                    "Vui lòng nhập lý do nghỉ");
        }

        if (request.getReason().trim().length() > 1000) {
            throw new RuntimeException(
                    "Lý do nghỉ không được vượt quá 1000 ký tự");
        }
    }

    // =========================================================
    // ENTITY -> RESPONSE DTO
    // =========================================================
    private EmployeeLeaveRequestResponseDTO toResponseDTO(
            EmployeeLeaveRequest leaveRequest) {

        return toResponseDTO(leaveRequest, new HashMap<>());
    }

    private EmployeeLeaveRequestResponseDTO toResponseDTO(
            EmployeeLeaveRequest leaveRequest,
            Map<Long, String> avatarCache) {

        ProviderEmployee employee =
                leaveRequest.getEmployee();

        String avatarUrl = employee.getAvatarUrl();

        if (avatarUrl == null || avatarUrl.isBlank()) {
            avatarUrl = avatarCache.computeIfAbsent(
                    employee.getUserId(),
                    userId -> authClient
                            .getUserInfoById(userId)
                            .getAvatarUrl());
        }

        return EmployeeLeaveRequestResponseDTO.builder()
                .leaveRequestId(leaveRequest.getLeaveRequestId())
                .employeeId(employee.getEmployeeId())
                .employeeUserId(employee.getUserId())
                .employeeName(employee.getDisplayName())
                .employeeAvatarUrl(avatarUrl)
                .providerId(employee.getProvider().getProfileId())
                .leaveType(leaveRequest.getLeaveType())
                .startDateTime(leaveRequest.getStartDateTime())
                .endDateTime(leaveRequest.getEndDateTime())
                .reason(leaveRequest.getReason())
                .status(leaveRequest.getStatus())
                .reviewNote(leaveRequest.getReviewNote())
                .reviewedAt(leaveRequest.getReviewedAt())
                .createdAt(leaveRequest.getCreatedAt())
                .updatedAt(leaveRequest.getUpdatedAt())
                .build();
    }
}