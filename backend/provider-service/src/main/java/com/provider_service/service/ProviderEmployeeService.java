package com.provider_service.service;

import java.util.List;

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
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderEmployeeService {

    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final AuthClient authClient;
    private final BookingClient bookingClient;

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

            employees.forEach(emp -> {
                if (!Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("LOCKED");
                } else if (busyIds.contains(emp.getEmployeeId())) {
                    emp.setWorkStatus("BUSY");
                } else {
                    emp.setWorkStatus("AVAILABLE");
                }
            });
        } catch (Exception e) {
            System.out.println("Không lấy được trạng thái bận từ booking-service: " + e.getMessage());

            employees.forEach(emp -> {
                if (Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("AVAILABLE");
                } else {
                    emp.setWorkStatus("LOCKED");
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

            employees.forEach(emp -> {
                if (!Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("LOCKED");
                } else if (busyIds.contains(emp.getEmployeeId())) {
                    emp.setWorkStatus("BUSY");
                } else {
                    emp.setWorkStatus("AVAILABLE");
                }
            });

        } catch (Exception e) {
            System.out.println(
                    "Không lấy được trạng thái bận từ booking-service: " + e.getMessage()
            );

            employees.forEach(emp -> {
                if (Boolean.TRUE.equals(emp.getIsActive())) {
                    emp.setWorkStatus("AVAILABLE");
                } else {
                    emp.setWorkStatus("LOCKED");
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
                .build();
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

        ProviderEmployee savedEmployee = providerEmployeeRepository.save(employee);

        return toResponseDTO(savedEmployee);
    }

    public ProviderEmployeeResponseDTO getMyEmployeeProfile(Long userId) {
        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(userId)
                .orElseThrow(() -> new RuntimeException("Tài khoản nhân viên đang bị khóa hoặc không tồn tại"));

        return toResponseDTO(employee);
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
