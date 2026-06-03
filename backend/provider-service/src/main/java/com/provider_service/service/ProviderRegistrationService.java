package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import com.provider_service.dto.CreateProviderOwnerRequestDTO;
import com.provider_service.dto.CreateProviderOwnerResponseDTO;
import com.provider_service.dto.ProviderRegisterRequestDTO;
import com.provider_service.dto.ProviderRegisterResponseDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.entity.ProviderRegistrationRequest;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.repository.ProviderRegistrationRequestRepository;
import com.provider_service.client.AuthClient;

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

        if (requestRepository.existsByShopName(request.getProviderName())
                || providerProfileRepository.existsByShopName(request.getProviderName())) {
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

        CreateProviderOwnerResponseDTO ownerResponse =
                authClient.createProviderOwner(ownerRequest);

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
    public ProviderRegistrationRequest rejectRequest(Long requestId) {
        ProviderRegistrationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ đăng ký"));

        if (!"PENDING".equals(request.getStatus())) {
            throw new RuntimeException("Hồ sơ này không còn ở trạng thái chờ duyệt");
        }

        request.setStatus("REJECTED");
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