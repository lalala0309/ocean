package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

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
    private final FileStorageService fileStorageService;

    /*
     * Dùng để mã hóa password trước khi lưu vào bảng
     * provider_registration_requests.
     *
     * Lưu ý:
     * - Không lưu password gốc / plaintext.
     * - Password trong bảng này sẽ là chuỗi BCrypt.
     */
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public ProviderRegisterResponseDTO registerProvider(
            ProviderRegisterRequestDTO request,
            MultipartFile identityFront,
            MultipartFile identityBack,
            MultipartFile certificate,
            MultipartFile businessLicense
    ) {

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
                List.of("PENDING", "APPROVED"));

        if (emailExistsInRequest) {
            throw new RuntimeException("Email này đang có hồ sơ đăng ký chờ duyệt hoặc đã được duyệt");
        }

        boolean phoneExistsInRequest = requestRepository.existsByPhoneAndStatusIn(
                request.getPhone(),
                List.of("PENDING", "APPROVED"));

        if (phoneExistsInRequest) {
            throw new RuntimeException("Số điện thoại này đang có hồ sơ đăng ký chờ duyệt hoặc đã được duyệt");
        }

        boolean nameExistsInActiveRequest = requestRepository.existsByShopNameAndStatusIn(
                request.getProviderName(),
                List.of("PENDING", "APPROVED"));

        boolean nameExistsInProfile = providerProfileRepository.existsByShopNameAndStatusIn(
                request.getProviderName(),
                List.of("ACTIVE"));

        if (nameExistsInActiveRequest || nameExistsInProfile) {
            throw new RuntimeException("Tên thương hiệu / cửa hàng đã tồn tại hoặc đang chờ duyệt");
        }

        String providerTypeForDb = convertProviderTypeForDb(request.getProviderType());

        if (identityFront == null || identityFront.isEmpty()) {
            throw new RuntimeException("Vui lòng upload ảnh CCCD mặt trước");
        }

        if (identityBack == null || identityBack.isEmpty()) {
            throw new RuntimeException("Vui lòng upload ảnh CCCD mặt sau");
        }

        if ("INDIVIDUAL".equals(providerTypeForDb)) {
            if (request.getExperienceYears() == null || request.getExperienceYears() < 0) {
                throw new RuntimeException("Vui lòng nhập số năm kinh nghiệm hợp lệ");
            }
        }

        if ("ORGANIZATION".equals(providerTypeForDb)) {
            if (request.getTaxCode() == null || request.getTaxCode().isBlank()) {
                throw new RuntimeException("Mã số thuế không được để trống");
            }

            if (businessLicense == null || businessLicense.isEmpty()) {
                throw new RuntimeException("Vui lòng upload giấy chứng nhận đăng ký kinh doanh");
            }
        }

        String encodedPassword = passwordEncoder.encode(request.getPassword());

        String identityFrontUrl = fileStorageService.saveFile(identityFront, "identity-front");
        String identityBackUrl = fileStorageService.saveFile(identityBack, "identity-back");
        String certificateUrl = fileStorageService.saveFile(certificate, "certificates");
        String businessLicenseUrl = fileStorageService.saveFile(businessLicense, "business-licenses");

        ProviderRegistrationRequest savedRequest = requestRepository.save(
            ProviderRegistrationRequest.builder()
                .ownerAuthId(null)

                .fullName(request.getFullName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(encodedPassword)
                .dateOfBirth(request.getDateOfBirth())
                .gender(request.getGender())

                .providerType(providerTypeForDb)
                .shopName(request.getProviderName())
                .shopPhone(request.getShopPhone())
                .serviceCategoryId(request.getServiceCategoryId())

                .identityNumber(request.getIdentityNumber())
                .identityFrontUrl(identityFrontUrl)
                .identityBackUrl(identityBackUrl)

                .experienceYears(request.getExperienceYears())
                .experienceDescription(request.getExperienceDescription())
                .certificateUrl(certificateUrl)

                .businessLicenseUrl(businessLicenseUrl)
                .taxCode(request.getTaxCode())

                .status("PENDING")
                .createdAt(LocalDateTime.now())
                .build());

        /*
        * Gửi email xác nhận Ocean đã nhận hồ sơ.
        * Email chạy bất đồng bộ (@Async), nên không làm chậm API.
        */
        emailService.sendRegistrationReceivedEmail(
                savedRequest.getEmail(),
                savedRequest.getFullName(),
                savedRequest.getShopName(),
                savedRequest.getProviderType(),
                savedRequest.getShopPhone());

        return new ProviderRegisterResponseDTO(
                savedRequest.getRequestId(),
                savedRequest.getStatus(),
                "Gửi hồ sơ thành công. Vui lòng chờ admin xét duyệt.");
    }

    public List<ProviderRegistrationRequest> getPendingRequests() {
        return requestRepository.findByStatus("PENDING");
    }

    public List<ProviderRegistrationRequest> getAllRequests() {
        return requestRepository.findAll();
    }

    public java.util.Map<String, Object> getRequestsPage(
            String status,
            String keyword,
            int page,
            int size) {

        String statusFilter = status == null
                || status.isBlank()
                || "ALL".equalsIgnoreCase(status)
                        ? null
                        : status.trim().toUpperCase(java.util.Locale.ROOT);

        String keywordFilter = keyword == null || keyword.isBlank()
                ? null
                : keyword.trim();

        var result = requestRepository.search(
                statusFilter,
                keywordFilter,
                org.springframework.data.domain.PageRequest.of(
                        Math.max(page, 0),
                        Math.min(Math.max(size, 1), 50),
                        org.springframework.data.domain.Sort.by("requestId")));

        return java.util.Map.of(
                "content", result.getContent(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "hasNext", result.hasNext(),
                "counts", java.util.Map.of(
                        "all", requestRepository.count(),
                        "pending", requestRepository.countByStatus("PENDING"),
                        "approved", requestRepository.countByStatus("APPROVED"),
                        "rejected", requestRepository.countByStatus("REJECTED")));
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

        /*
         * Password lấy từ provider_registration_requests lúc này đã là BCrypt.
         */
        ownerRequest.setPassword(request.getPassword());

        /*
         * Báo cho auth-service biết:
         * password này đã mã hóa rồi, không được encode lại.
         */
        ownerRequest.setPasswordEncoded(true);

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
                .registrationRequestId(request.getRequestId())
                .serviceCategoryId(request.getServiceCategoryId())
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

                // Chỉ copy kinh nghiệm sang profile nếu là cá nhân.
                // Giấy tờ nhạy cảm vẫn nằm ở provider_registration_requests.
                .experienceYears(
                        "INDIVIDUAL".equals(request.getProviderType())
                                ? request.getExperienceYears()
                                : null
                )
                .experienceDescription(
                        "INDIVIDUAL".equals(request.getProviderType())
                                ? request.getExperienceDescription()
                                : null
                )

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
                request.getFullName());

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
                reason);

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
                .identityNumber(request.getIdentityNumber())
                .identityFrontUrl(request.getIdentityFrontUrl())
                .identityBackUrl(request.getIdentityBackUrl())
                .experienceYears(request.getExperienceYears())
                .experienceDescription(request.getExperienceDescription())
                .certificateUrl(request.getCertificateUrl())
                .businessLicenseUrl(request.getBusinessLicenseUrl())
                .taxCode(request.getTaxCode())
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