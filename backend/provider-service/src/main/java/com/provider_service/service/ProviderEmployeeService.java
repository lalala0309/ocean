package com.provider_service.service;

import java.util.List;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.provider_service.client.AuthClient;
import com.provider_service.client.BookingClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.CreateEmployeeRequestDTO;
import com.provider_service.dto.CreateEmployeeResponseDTO;
import com.provider_service.dto.ProviderEmployeeResponseDTO;
import com.provider_service.dto.UpdateProviderEmployeeRequestDTO;
import com.provider_service.dto.UpdateUserInfoRequestDTO;
import com.provider_service.dto.EmployeeAssignmentStatusDTO;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.repository.EmployeeLeaveRequestRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderEmployeeService {

    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final AuthClient authClient;
    private final BookingClient bookingClient;
    private final EmployeeLeaveRequestRepository leaveRequestRepository;

    public List<ProviderEmployeeResponseDTO> getEmployeesByProviderUserId(Long providerUserId) {
        ProviderProfile profile = providerProfileRepository.findByUserId(providerUserId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        List<ProviderEmployeeResponseDTO> employees = providerEmployeeRepository
                .findByProvider_ProfileId(profile.getProfileId())
                .stream()
                .filter(employee -> !"DELETED".equals(employee.getWorkStatus()))
                .map(this::toResponseDTO)
                .toList();

        List<Long> employeeIds = employees.stream()
                .filter(emp -> Boolean.TRUE.equals(emp.getIsActive()))
                .map(ProviderEmployeeResponseDTO::getEmployeeId)
                .toList();

        try {
            List<Long> busyIds = employeeIds.isEmpty()
                    ? List.of()
                    : bookingClient.getBusyEmployeeIds(employeeIds);

            LocalDateTime currentTime = LocalDateTime.now();

            employees.forEach(emp -> {

                if (!Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("LOCKED");
                    return;
                }

                boolean isOff =
                        leaveRequestRepository.isEmployeeCurrentlyOff(
                                emp.getEmployeeId(),
                                currentTime);

                if (isOff) {
                    emp.setWorkStatus("OFF");
                } else if (busyIds.contains(emp.getEmployeeId())) {
                    emp.setWorkStatus("BUSY");
                } else {
                    emp.setWorkStatus("AVAILABLE");
                }
            });
        } catch (Exception e) {
            System.out.println(
                    "Không lấy được trạng thái bận từ booking-service: "
                            + e.getMessage());

            LocalDateTime currentTime = LocalDateTime.now();

            employees.forEach(emp -> {

                if (!Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("LOCKED");
                    return;
                }

                boolean isOff =
                        leaveRequestRepository.isEmployeeCurrentlyOff(
                                emp.getEmployeeId(),
                                currentTime);

                if (isOff) {
                    emp.setWorkStatus("OFF");
                } else {
                    emp.setWorkStatus("AVAILABLE");
                }
            });
        }

        return employees;
    }

    public List<ProviderEmployeeResponseDTO> getEmployeesByProviderId(Long providerId) {
        ProviderProfile profile = providerProfileRepository.findByProfileId(providerId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        List<ProviderEmployeeResponseDTO> employees = providerEmployeeRepository
                .findByProvider_ProfileId(profile.getProfileId())
                .stream()
                .filter(employee -> !"DELETED".equals(employee.getWorkStatus()))
                .map(this::toResponseDTO)
                .toList();

        List<Long> employeeIds = employees.stream()
                .filter(emp -> Boolean.TRUE.equals(emp.getIsActive()))
                .map(ProviderEmployeeResponseDTO::getEmployeeId)
                .toList();

        try {
            List<Long> busyIds = employeeIds.isEmpty()
                    ? List.of()
                    : bookingClient.getBusyEmployeeIds(employeeIds);

            LocalDateTime currentTime = LocalDateTime.now();

            employees.forEach(emp -> {

                if (!Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("LOCKED");
                    return;
                }

                boolean isOff =
                        leaveRequestRepository.isEmployeeCurrentlyOff(
                                emp.getEmployeeId(),
                                currentTime);

                if (isOff) {
                    emp.setWorkStatus("OFF");
                } else if (busyIds.contains(emp.getEmployeeId())) {
                    emp.setWorkStatus("BUSY");
                } else {
                    emp.setWorkStatus("AVAILABLE");
                }
            });

        } catch (Exception e) {
            System.out.println(
                    "Không lấy được trạng thái bận từ booking-service: "
                            + e.getMessage());

            LocalDateTime currentTime = LocalDateTime.now();

            employees.forEach(emp -> {

                if (!Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("LOCKED");
                    return;
                }

                boolean isOff =
                        leaveRequestRepository.isEmployeeCurrentlyOff(
                                emp.getEmployeeId(),
                                currentTime);

                if (isOff) {
                    emp.setWorkStatus("OFF");
                } else {
                    emp.setWorkStatus("AVAILABLE");
                }
            });
        }

        return employees;
    }

    @Transactional
    public ProviderEmployeeResponseDTO createEmployee(
            Long providerUserId,
            CreateEmployeeRequestDTO request) {

        ProviderProfile profile = providerProfileRepository.findByUserId(providerUserId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));
        System.out.println("Provider user id: " + providerUserId);

        CreateEmployeeResponseDTO authResponse = authClient.createEmployee(request);

        ProviderEmployee employee = ProviderEmployee.builder()
                .provider(profile)
                .userId(authResponse.getAuthId())
                .displayName(request.getFullName())
                .avatarUrl(request.getAvatarUrl())
                .workStatus("AVAILABLE")
                .isActive(true)
                .commissionRate(resolveCommissionRate(
                        request.getCommissionRate(),
                        profile.getDefaultCommissionRate()))
                .build();

        ProviderEmployee savedEmployee = providerEmployeeRepository.save(employee);

        return toResponseDTO(savedEmployee);
    }

    @Transactional
    public ProviderEmployeeResponseDTO toggleEmployeeActive(Long employeeId) {
        ProviderEmployee employee = providerEmployeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));

        boolean newActiveStatus = !Boolean.TRUE.equals(employee.getIsActive());

        employee.setIsActive(newActiveStatus);

        if (!newActiveStatus) {
            employee.setWorkStatus("LOCKED");
        } else {
            employee.setWorkStatus("AVAILABLE");
            employee.setLeftAt(null);
        }

        ProviderEmployee savedEmployee = providerEmployeeRepository.save(employee);

        return toResponseDTO(savedEmployee);
    }

    private ProviderEmployeeResponseDTO toResponseDTO(ProviderEmployee employee) {
        AuthUserInfoDTO user = authClient.getUserInfoById(employee.getUserId());

        String avatarUrl = employee.getAvatarUrl();

        if (avatarUrl == null || avatarUrl.isBlank()) {
            avatarUrl = user.getAvatarUrl();
        }

        return ProviderEmployeeResponseDTO.builder()
                .employeeId(employee.getEmployeeId())
                .providerId(employee.getProvider().getProfileId())
                .userId(employee.getUserId())

                .displayName(employee.getDisplayName())
                .avatarUrl(avatarUrl)
                .coverUrl(user.getCoverUrl())
                .workStatus(employee.getWorkStatus())
                .isActive(employee.getIsActive())
                .joinedAt(employee.getJoinedAt())
                .leftAt(employee.getLeftAt())
                .updatedAt(employee.getUpdatedAt())

                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .gender(user.getGender())
                .dateOfBirth(user.getDateOfBirth())
                .shopName(employee.getProvider().getShopName())
                .ratingAvg(
                        employee.getRatingAvg() != null
                                ? employee.getRatingAvg()
                                : java.math.BigDecimal.ZERO)
                .ratingCount(
                        employee.getRatingCount() != null
                                ? employee.getRatingCount()
                                : 0)
                .bookingCount(
                        employee.getBookingCount() != null
                                ? employee.getBookingCount()
                                : 0L)
                
                .commissionRate(
                        employee.getCommissionRate() != null
                                ? employee.getCommissionRate()
                                : java.math.BigDecimal.ZERO)
                .build();
    }

    private java.math.BigDecimal validateCommissionRate(java.math.BigDecimal rate) {
        if (rate.compareTo(java.math.BigDecimal.ZERO) < 0
                || rate.compareTo(new java.math.BigDecimal("100")) > 0) {
            throw new RuntimeException("Tỷ lệ hoa hồng phải từ 0 đến 100");
        }
        return rate.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private java.math.BigDecimal resolveCommissionRate(
            java.math.BigDecimal requested,
            java.math.BigDecimal shopDefault) {
        if (requested != null) {
            return validateCommissionRate(requested);
        }
        return shopDefault != null
                ? shopDefault
                : new java.math.BigDecimal("10.00");
    }

    @Transactional
    public ProviderEmployeeResponseDTO updateEmployee(
            Long employeeId,
            UpdateProviderEmployeeRequestDTO request) {

        ProviderEmployee employee = providerEmployeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));

        UpdateUserInfoRequestDTO userRequest = new UpdateUserInfoRequestDTO();
        userRequest.setFullName(request.getFullName());
        userRequest.setEmail(request.getEmail());
        userRequest.setPhone(request.getPhone());
        userRequest.setGender(request.getGender());
        userRequest.setDateOfBirth(request.getDateOfBirth());
        userRequest.setAvatarUrl(request.getAvatarUrl());

        authClient.updateUserInfoById(employee.getUserId(), userRequest);

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            employee.setDisplayName(request.getFullName());
        }

        if (request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()) {
            employee.setAvatarUrl(request.getAvatarUrl());
        }

        if (request.getCommissionRate() != null) {
            employee.setCommissionRate(
                    validateCommissionRate(request.getCommissionRate()));
        }

        ProviderEmployee savedEmployee = providerEmployeeRepository.save(employee);

        return toResponseDTO(savedEmployee);
    }

    public ProviderEmployeeResponseDTO getMyEmployeeProfile(Long userId) {

        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(userId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Tài khoản nhân viên đang bị khóa hoặc không tồn tại"));

        ProviderEmployeeResponseDTO dto = toResponseDTO(employee);

        boolean isOff =
                leaveRequestRepository.isEmployeeCurrentlyOff(
                        employee.getEmployeeId(),
                        LocalDateTime.now());

        if (isOff) {
            dto.setWorkStatus("OFF");
        }

        return dto;
    }

    public EmployeeAssignmentStatusDTO getEmployeeAssignmentStatus(
            Long providerId,
            Long employeeId) {

        ProviderEmployee employee = providerEmployeeRepository.findById(employeeId)
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy nhân viên"));

        // Kiểm tra nhân viên có thuộc đúng provider hay không
        if (!employee.getProvider()
                .getProfileId()
                .equals(providerId)) {

            throw new RuntimeException(
                    "Nhân viên không thuộc nhà cung cấp này");
        }

        // Nhân viên bị khóa
        if (!Boolean.TRUE.equals(employee.getIsActive())) {

            return EmployeeAssignmentStatusDTO.builder()
                    .employeeId(employee.getEmployeeId())
                    .providerId(providerId)
                    .userId(employee.getUserId())
                    .workStatus("LOCKED")
                    .active(false)
                    .assignable(false)
                    .build();
        }

        // Kiểm tra nhân viên có đang trong thời gian nghỉ không
        boolean isOff =
                leaveRequestRepository.isEmployeeCurrentlyOff(
                        employee.getEmployeeId(),
                        LocalDateTime.now());

        if (isOff) {

            return EmployeeAssignmentStatusDTO.builder()
                    .employeeId(employee.getEmployeeId())
                    .providerId(providerId)
                    .userId(employee.getUserId())
                    .workStatus("OFF")
                    .active(true)
                    .assignable(false)
                    .build();
        }

        // Không khóa, không nghỉ -> có thể xét phân công
        return EmployeeAssignmentStatusDTO.builder()
                .employeeId(employee.getEmployeeId())
                .providerId(providerId)
                .userId(employee.getUserId())
                .workStatus("AVAILABLE")
                .active(true)
                .assignable(true)
                .build();
    }

    public EmployeeAssignmentStatusDTO getEmployeeScheduledAvailability(
            Long providerId,
            Long employeeId,
            LocalDateTime scheduledTime,
            Integer durationMinutes
    ) {

        if (scheduledTime == null
                || durationMinutes == null
                || durationMinutes <= 0) {
            throw new IllegalArgumentException(
                    "Thời gian đặt lịch không hợp lệ");
        }

        ProviderEmployee employee = providerEmployeeRepository
                .findById(employeeId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Không tìm thấy nhân viên"));

        if (!employee.getProvider().getProfileId().equals(providerId)) {
            throw new IllegalArgumentException(
                    "Nhân viên không thuộc nhà cung cấp này");
        }

        boolean active = Boolean.TRUE.equals(employee.getIsActive())
                && !"DELETED".equalsIgnoreCase(employee.getWorkStatus())
                && !"LOCKED".equalsIgnoreCase(employee.getWorkStatus());

        if (!active) {
            return EmployeeAssignmentStatusDTO.builder()
                    .employeeId(employee.getEmployeeId())
                    .providerId(providerId)
                    .userId(employee.getUserId())
                    .workStatus("LOCKED")
                    .active(false)
                    .assignable(false)
                    .build();
        }

        LocalDateTime endTime = scheduledTime.plusMinutes(durationMinutes);

        boolean hasApprovedLeave =
                leaveRequestRepository.existsApprovedLeaveOverlap(
                        employeeId,
                        scheduledTime,
                        endTime
                );

        return EmployeeAssignmentStatusDTO.builder()
                .employeeId(employee.getEmployeeId())
                .providerId(providerId)
                .userId(employee.getUserId())
                .workStatus(hasApprovedLeave ? "OFF" : "AVAILABLE")
                .active(true)
                .assignable(!hasApprovedLeave)
                .build();
    }

    // Khóa / mở khóa tài khoản nhân viên
    @Transactional
    public ProviderEmployeeResponseDTO toggleEmployeeStatus(Long employeeId) {
        ProviderEmployee employee = providerEmployeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));

        boolean currentActive = Boolean.TRUE.equals(employee.getIsActive());
        boolean newActive = !currentActive;

        employee.setIsActive(newActive);

        if (newActive) {
            employee.setWorkStatus("AVAILABLE");
            employee.setLeftAt(null);

            // Mở lại tài khoản đăng nhập
            authClient.updateUserStatus(employee.getUserId(), "ACTIVE");
        } else {
            employee.setWorkStatus("LOCKED");

            // Khóa tài khoản đăng nhập
            authClient.updateUserStatus(employee.getUserId(), "INACTIVE");
        }

        ProviderEmployee savedEmployee = providerEmployeeRepository.save(employee);

        return toResponseDTO(savedEmployee);
    }

    // Xóa mềm nhân viên khỏi cửa hàng
    @Transactional
    public void deleteEmployee(Long employeeId) {
        ProviderEmployee employee = providerEmployeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));

        employee.setIsActive(false);
        employee.setWorkStatus("DELETED");
        employee.setLeftAt(java.time.LocalDateTime.now());

        providerEmployeeRepository.save(employee);

        // Xóa nhân viên thì khóa luôn tài khoản đăng nhập
        authClient.updateUserStatus(employee.getUserId(), "INACTIVE");
    }
}
