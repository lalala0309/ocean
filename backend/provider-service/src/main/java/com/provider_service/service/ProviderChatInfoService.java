package com.provider_service.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.provider_service.client.AreaClient;
import com.provider_service.client.AuthClient;
import com.provider_service.client.ServiceCategoryClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.ServiceCategoryResponseDTO;
import com.provider_service.dto.chat.ProviderChatInfoResponseDTO;
import com.provider_service.dto.chat.ProviderEmployeeChatInfoResponseDTO;
import com.provider_service.entity.ProviderAddress;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderAddressRepository;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderChatInfoService {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final ServiceCategoryClient serviceCategoryClient;
    private final AuthClient authClient;
    private final ProviderAddressRepository providerAddressRepository;
    private final AreaClient areaClient;

    public ProviderChatInfoResponseDTO getProviderChatInfo(Long providerId) {

        System.out.println(">>>>> [DEBUG] getProviderChatInfo() duoc goi voi providerId = " + providerId);

        ProviderProfile provider = providerProfileRepository.findById(providerId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cửa hàng"));

        System.out.println(">>>>> [DEBUG] Tim thay provider: profileId=" + provider.getProfileId()
                + " | userId=" + provider.getUserId()
                + " | shopName=" + provider.getShopName()
                + " | providerType=[" + provider.getProviderType() + "]"
                + " | class="
                + (provider.getProviderType() == null ? "null" : provider.getProviderType().getClass().getName()));

        String serviceCategoryName = "Chưa có danh mục";

        if (provider.getServiceCategoryId() != null) {
            try {
                ServiceCategoryResponseDTO category = serviceCategoryClient
                        .getCategoryById(provider.getServiceCategoryId());

                if (category != null && category.getName() != null) {
                    serviceCategoryName = category.getName();
                }
            } catch (Exception e) {
                serviceCategoryName = "Không xác định";
            }
        }

        AuthUserInfoDTO owner = authClient.getUserInfoById(provider.getUserId());

        ProviderAddress address = providerAddressRepository
                .findByProvider_ProfileIdAndIsPrimaryTrue(provider.getProfileId())
                .orElse(null);

        String fullAddress = null;

        if (address != null) {
            String addressDetail = address.getAddressText();
            String communeName = "";
            String provinceName = "";

            try {
                if (address.getCommuneCode() != null) {
                    communeName = areaClient.getCommune(address.getCommuneCode()).getName();
                }

                if (address.getProvinceCode() != null) {
                    provinceName = areaClient.getProvince(address.getProvinceCode()).getName();
                }
            } catch (Exception ignored) {
            }

            fullAddress = String.join(", ",
                    List.of(addressDetail, communeName, provinceName)
                            .stream()
                            .filter(s -> s != null && !s.isBlank())
                            .toList());
        }

        ProviderChatInfoResponseDTO response = ProviderChatInfoResponseDTO.builder()
                .providerId(provider.getProfileId())
                .ownerUserId(provider.getUserId())
                .providerType(provider.getProviderType())
                .shopName(provider.getShopName())
                .avatarUrl(provider.getAvatarUrl())
                .description(provider.getDescription())
                .serviceCategoryId(provider.getServiceCategoryId())
                .serviceCategoryName(serviceCategoryName)
                .phone(provider.getPhone())
                .ratingAvg(provider.getRatingAvg())
                .ratingCount(provider.getRatingCount())
                .status(provider.getStatus())
                .open(provider.getIsOpen())
                .email(owner.getEmail())
                .fullAddress(fullAddress)
                .build();

        System.out.println(">>>>> [DEBUG] Response tra ve: providerId=" + response.getProviderId()
                + " | providerType=[" + response.getProviderType() + "]");

        return response;
    }

    public List<ProviderEmployeeChatInfoResponseDTO> getProviderEmployees(Long providerId) {

        ProviderProfile provider = providerProfileRepository.findById(providerId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cửa hàng"));

        return providerEmployeeRepository.findByProvider_ProfileId(providerId)
                .stream()
                .map(employee -> toEmployeeChatInfo(employee, provider.getShopName()))
                .toList();
    }

    public ProviderEmployeeChatInfoResponseDTO getEmployeeByUserId(
            Long providerId,
            Long staffUserId) {

        ProviderProfile provider = providerProfileRepository.findById(providerId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cửa hàng"));

        ProviderEmployee employee = providerEmployeeRepository
                .findByProvider_ProfileIdAndUserId(providerId, staffUserId)
                .orElseThrow(() -> new RuntimeException("Nhân viên không thuộc cửa hàng này"));

        return toEmployeeChatInfo(employee, provider.getShopName());
    }

    private ProviderEmployeeChatInfoResponseDTO toEmployeeChatInfo(
            ProviderEmployee employee,
            String shopName) {

        AuthUserInfoDTO user = null;

        try {
            user = authClient.getUserInfoById(employee.getUserId());
        } catch (Exception ignored) {
        }

        return ProviderEmployeeChatInfoResponseDTO.builder()
                .employeeId(employee.getEmployeeId())
                .providerId(employee.getProvider().getProfileId())
                .userId(employee.getUserId())
                .displayName(
                        employee.getDisplayName() != null
                                ? employee.getDisplayName()
                                : user != null ? user.getFullName() : null)
                .avatarUrl(
                        employee.getAvatarUrl() != null
                                ? employee.getAvatarUrl()
                                : user != null ? user.getAvatarUrl() : null)
                .workStatus(employee.getWorkStatus())
                .active(employee.getIsActive())
                .shopName(shopName)
                .build();
    }

    public ProviderChatInfoResponseDTO getProviderByOwnerUserId(Long ownerUserId) {

        ProviderProfile provider = providerProfileRepository.findByUserId(ownerUserId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cửa hàng của chủ này"));

        return getProviderChatInfo(provider.getProfileId());
    }
}
