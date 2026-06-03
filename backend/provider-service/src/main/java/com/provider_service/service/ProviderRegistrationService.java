package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.CreateProviderOwnerRequestDTO;
import com.provider_service.dto.CreateProviderOwnerResponseDTO;
import com.provider_service.dto.ProviderRegisterRequestDTO;
import com.provider_service.dto.ProviderRegisterResponseDTO;
import com.provider_service.dto.ProviderRegistrationDetailDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.entity.ProviderRegistrationRequest;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.repository.ProviderRegistrationRequestRepository;

import feign.FeignException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderRegistrationService {

    private final AuthClient authClient;
    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderRegistrationRequestRepository requestRepository;
    private final EmailService emailService;

    @Transactional
    public ProviderRegisterResponseDTO registerProvider(ProviderRegisterRequestDTO request) {

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new RuntimeException("Mật khẩu xác nhận không khớp");
        }
        Boolean emailExistsInAuth = authClient.existsByEmail(request.getEmail());
        if (Boolean.TRUE.equals(emailExistsInAuth)) {
            throw new RuntimeException("Email đã tồn tại trong hệ thống");
        }

        Boolean phoneExistsInAuth = authClient.existsByPhone(request.getPhone());
        if (Boolean.TRUE.equals(phoneExistsInAuth)) {
            throw new RuntimeException("Số điện thoại đã tồn tại trong hệ thống");
        }

        boolean emailExistsInRequest = requestRepository.existsByEmailAndStatusIn(
                request.getEmail(),
                List.of("PENDING", "APPROVED")
        );

        if (emailExistsInRequest) {
            throw new RuntimeException("Email này đang có hồ sơ đăng ký chờ duyệt hoặc đã được duyệt");
        }

        boolean phoneExistsInRequest = requestRepository.existsByPhoneAndStatusIn(
                request.getPhone(),
                List.of("PENDING", "APPROVED")
        );

        if (phoneExistsInRequest) {
            throw new RuntimeException("Số điện thoại này đang có hồ sơ đăng ký chờ duyệt hoặc đã được duyệt");
}

        boolean nameExistsInActiveRequest =
                requestRepository.existsByShopNameAndStatusIn(
                        request.getProviderName(),
                        List.of("PENDING", "APPROVED")
                );

        boolean nameExistsInProfile =
                providerProfileRepository.existsByShopNameAndStatusIn(
                        request.getProviderName(),
                        List.of("ACTIVE")
                );

        if (nameExistsInActiveRequest || nameExistsInProfile) {
            throw new RuntimeException("Tên thương hiệu / cửa hàng đã tồn tại hoặc đang chờ duyệt");
        }

        String providerTypeForDb = convertProviderTypeForDb(request.getProviderType());

        ProviderRegistrationRequest savedRequest = requestRepository.save(
                ProviderRegistrationRequest.builder()
                        .ownerAuthId(null)

                        .fullName(request.getFullName())
                        .email(request.getEmail())
                        .phone(request.getPhone())
                        .password(request.getPassword())
                        .dateOfBirth(request.getDateOfBirth())
                        .gender(request.getGender())

                        .providerType(providerTypeForDb)
                        .shopName(request.getProviderName())
                        .shopPhone(request.getShopPhone())
                        .serviceCategoryId(request.getServiceCategoryId())

                        .status("PENDING")
                        .createdAt(LocalDateTime.now())
                        .build()
        );

        return new ProviderRegisterResponseDTO(
                savedRequest.getRequestId(),
                savedRequest.getStatus(),
                "Gửi hồ sơ thành công. Vui lòng chờ admin xét duyệt."
        );
    }

    public List<ProviderRegistrationRequest> getPendingRequests() {
        return requestRepository.findByStatus("PENDING");
    }

    public List<ProviderRegistrationRequest> getAllRequests() {
        return requestRepository.findAll();
    }

    @Transactional
    public ProviderProfile approveRequest(Long requestId) {

        ProviderRegistrationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ đăng ký"));

        if (!"PENDING".equals(request.getStatus())) {
            throw new RuntimeException("Hồ sơ này không còn ở trạng thái chờ duyệt");
        }

        CreateProviderOwnerRequestDTO ownerRequest = new CreateProviderOwnerRequestDTO();
        ownerRequest.setFullName(request.getFullName());
        ownerRequest.setEmail(request.getEmail());
        ownerRequest.setPhone(request.getPhone());
        ownerRequest.setPassword(request.getPassword());
        ownerRequest.setDateOfBirth(request.getDateOfBirth());
        ownerRequest.setGender(request.getGender());
        ownerRequest.setProviderType(request.getProviderType());

        CreateProviderOwnerResponseDTO ownerResponse;

        try {
            ownerResponse = authClient.createProviderOwner(ownerRequest);
        } catch (FeignException e) {
            String errorBody = e.contentUTF8();

            if (errorBody.contains("Email")) {
                throw new RuntimeException("Email đã tồn tại");
            }

            if (errorBody.contains("Số điện thoại")) {
                throw new RuntimeException("Số điện thoại đã tồn tại");
            }

            throw new RuntimeException("Không thể tạo tài khoản chủ sở hữu");
        }

        LocalDateTime now = LocalDateTime.now();

        ProviderProfile profile = ProviderProfile.builder()
                .userId(ownerResponse.getAuthId())
                .providerType(request.getProviderType())
                .shopName(request.getShopName())
                .phone(request.getShopPhone())
                .description(null)
                .avatarUrl(null)
                .coverUrl(null)
                .status("ACTIVE")
                .isOpen(true)
                .ratingAvg(BigDecimal.ZERO)
                .ratingCount(0)
                .createdAt(now)
                .updatedAt(now)
                .build();

        ProviderProfile savedProfile = providerProfileRepository.save(profile);

        request.setOwnerAuthId(ownerResponse.getAuthId());
        request.setStatus("APPROVED");
        request.setReviewedAt(now);
        requestRepository.save(request);

        emailService.sendApprovedEmail(
                request.getEmail(),
                request.getFullName()
        );

        return savedProfile;
    }

    @Transactional
    public ProviderRegistrationRequest rejectRequest(Long requestId, String reason) {

        ProviderRegistrationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ đăng ký"));

        if (!"PENDING".equals(request.getStatus())) {
            throw new RuntimeException("Hồ sơ này không còn ở trạng thái chờ duyệt");
        }

        request.setStatus("REJECTED");
        request.setRejectReason(reason);
        request.setReviewedAt(LocalDateTime.now());

        ProviderRegistrationRequest savedRequest = requestRepository.save(request);

        emailService.sendRejectedEmail(
                request.getEmail(),
                request.getFullName(),
                reason
        );

        return savedRequest;
    }

    public ProviderRegistrationDetailDTO getRequestDetail(Long requestId) {

        ProviderRegistrationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ đăng ký"));

        return ProviderRegistrationDetailDTO.builder()
                .requestId(request.getRequestId())
                .ownerAuthId(request.getOwnerAuthId())

                .fullName(request.getFullName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .dateOfBirth(request.getDateOfBirth())
                .gender(request.getGender())

                .providerType(request.getProviderType())
                .shopName(request.getShopName())
                .shopPhone(request.getShopPhone())
                .serviceCategoryId(request.getServiceCategoryId())

                .status(request.getStatus())
                .rejectReason(request.getRejectReason())
                .createdAt(request.getCreatedAt())
                .reviewedAt(request.getReviewedAt())
                .build();
    }

    private String convertProviderTypeForDb(String providerType) {
        if ("individual".equalsIgnoreCase(providerType)) {
            return "INDIVIDUAL";
        }

        if ("collective".equalsIgnoreCase(providerType)) {
            return "ORGANIZATION";
        }

        throw new RuntimeException("Hình thức tổ chức vận hành không hợp lệ");
    }
}