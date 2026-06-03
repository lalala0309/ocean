package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthUserInfoDTO;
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

    @Transactional
    public ProviderRegisterResponseDTO registerProvider(ProviderRegisterRequestDTO request) {

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new RuntimeException("Mật khẩu xác nhận không khớp");
        }

        boolean nameExistsInActiveRequest =
                requestRepository.existsByShopNameAndStatusIn(
                        request.getProviderName(),
                        List.of("PENDING", "APPROVED")
                );

        boolean nameExistsInProfile =
                providerProfileRepository.existsByShopName(request.getProviderName());

        if (nameExistsInActiveRequest || nameExistsInProfile) {
            throw new RuntimeException("Tên thương hiệu / cửa hàng đã tồn tại");
        }

        String providerTypeForDb = convertProviderTypeForDb(request.getProviderType());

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

        if (ownerResponse == null || ownerResponse.getAuthId() == null) {
            throw new RuntimeException("Không thể tạo tài khoản chủ sở hữu");
        }

        ProviderRegistrationRequest savedRequest = requestRepository.save(
                ProviderRegistrationRequest.builder()
                        .ownerAuthId(ownerResponse.getAuthId())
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
                ownerResponse.getAuthId(),
                savedRequest.getStatus(),
                "Gửi hồ sơ thành công. Hồ sơ đang chờ admin xét duyệt."
        );
    }

    public List<ProviderRegistrationRequest> getPendingRequests() {
        return requestRepository.findByStatus("PENDING");
    }

    public List<ProviderRegistrationRequest> getAllRequests() {
        return requestRepository.findAll();
    }

    public ProviderRegistrationDetailDTO getRequestDetail(Long requestId) {
        ProviderRegistrationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ đăng ký"));

        AuthUserInfoDTO owner = authClient.getUserInfoById(request.getOwnerAuthId());

        return ProviderRegistrationDetailDTO.builder()
                .requestId(request.getRequestId())
                .ownerAuthId(request.getOwnerAuthId())
                .fullName(owner.getFullName())
                .email(owner.getEmail())
                .phone(owner.getPhone())
                .dateOfBirth(owner.getDateOfBirth())
                .gender(owner.getGender())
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

    @Transactional
    public ProviderProfile approveRequest(Long requestId) {
        ProviderRegistrationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ đăng ký"));

        if (!"PENDING".equals(request.getStatus())) {
            throw new RuntimeException("Hồ sơ này không còn ở trạng thái chờ duyệt");
        }

        LocalDateTime now = LocalDateTime.now();

        ProviderProfile profile = ProviderProfile.builder()
                .userId(request.getOwnerAuthId())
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

        request.setStatus("APPROVED");
        request.setReviewedAt(now);
        requestRepository.save(request);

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

        return requestRepository.save(request);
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