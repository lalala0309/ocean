package com.service_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.service_service.client.ProviderClient;
import com.service_service.dto.CreateCategoryRequest;
import com.service_service.dto.ServiceCategoryProviderDTO; // ← thêm
import com.service_service.dto.ServiceCategoryProviderResponseDTO;
import com.service_service.dto.ServiceCategoryRequestDTO;
import com.service_service.dto.ServiceCategoryResponseDTO;
import com.service_service.dto.UpdateCategoryRequest;
import com.service_service.entity.ServiceCategory;
import com.service_service.repository.ServiceCategoryRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServiceCategoryService {

    private final ServiceCategoryRepository serviceCategoryRepository;
    private final ProviderClient providerClient;

    public List<ServiceCategoryResponseDTO> getAll() {
        return serviceCategoryRepository.findAll()
                .stream()
                .map(category -> ServiceCategoryResponseDTO.builder()
                        .categoryId(category.getCategoryId())
                        .name(category.getName())
                        .description(category.getDescription())
                        .isActive(category.getIsActive())
                        .parentId(category.getParent() != null
                                ? category.getParent().getCategoryId()
                                : null)
                        .parentName(category.getParent() != null
                                ? category.getParent().getName()
                                : null)
                        .partnerCount(
                                providerClient.countProvidersByServiceCategory(
                                        category.getCategoryId()))
                        .build())
                .toList();
    }

    public List<ServiceCategoryResponseDTO> getRegistrationCategories() {
        return serviceCategoryRepository
                .findByParentIsNullAndIsActiveTrue()
                .stream()
                .map(category -> ServiceCategoryResponseDTO.builder()
                        .categoryId(category.getCategoryId())
                        .name(category.getName())
                        .description(category.getDescription())
                        .isActive(category.getIsActive())
                        .parentId(null)
                        .parentName(null)
                        .partnerCount(
                                providerClient.countProvidersByServiceCategory(
                                        category.getCategoryId()))
                        .build())
                .toList();
        }

        // =====================================================
        // DANH MỤC GỐC DÀNH CHO TRANG HOME
        // =====================================================

        public List<ServiceCategoryResponseDTO> getHomeCategories() {

        return serviceCategoryRepository

                .findByParentIsNullAndIsActiveTrue()

                .stream()

                // Chỉ lấy danh mục gốc do Admin quản lý.
                .filter(category -> category.getProvider() == null)

                .map(category -> ServiceCategoryResponseDTO.builder()

                        .categoryId(category.getCategoryId())

                        .name(category.getName())

                        .description(category.getDescription())

                        .isActive(category.getIsActive())

                        .parentId(null)

                        .parentName(null)

                        .build()
                )

                .toList();
        }

    public ServiceCategoryResponseDTO getById(Long id) {
        ServiceCategory category = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));

        return ServiceCategoryResponseDTO.builder()
                .categoryId(category.getCategoryId())
                .name(category.getName())
                .description(category.getDescription())
                .isActive(category.getIsActive())
                .parentId(category.getParent() != null
                        ? category.getParent().getCategoryId()
                        : null)
                .parentName(category.getParent() != null
                        ? category.getParent().getName()
                        : null)
                .partnerCount(
                        providerClient.countProvidersByServiceCategory(
                                category.getCategoryId()))
                .build();
    }

    public String create(ServiceCategoryRequestDTO request) {
        ServiceCategory category = new ServiceCategory();
        category.setName(request.getName());
        category.setDescription(request.getDescription());
        category.setIsActive(true);
        category.setCreatedAt(LocalDateTime.now());

        if (request.getParentId() != null) {
            ServiceCategory parent = serviceCategoryRepository.findById(request.getParentId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ cha"));
            category.setParent(parent);
        }

        serviceCategoryRepository.save(category);
        return "Thêm loại dịch vụ thành công";
    }

    public String update(Long id, ServiceCategoryRequestDTO request) {
        ServiceCategory category = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));

        category.setName(request.getName());
        category.setDescription(request.getDescription());

        if (request.getParentId() != null) {
            ServiceCategory parent = serviceCategoryRepository.findById(request.getParentId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ cha"));
            category.setParent(parent);
        } else {
            category.setParent(null);
        }

        serviceCategoryRepository.save(category);
        return "Cập nhật loại dịch vụ thành công";
    }

    public String changeStatus(Long id) {
        ServiceCategory category = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));
        category.setIsActive(!Boolean.TRUE.equals(category.getIsActive()));
        serviceCategoryRepository.save(category);
        return "Cập nhật trạng thái thành công";
    }

    public List<ServiceCategoryProviderResponseDTO> getCategoriesByProvider(Long providerId) {
        return serviceCategoryRepository
                .findByProviderAndIsActiveTrue(providerId)
                .stream()
                .map(this::toProviderDTO)
                .collect(Collectors.toList());
    }

    public ServiceCategoryProviderResponseDTO createCategory(CreateCategoryRequest req) {
        ServiceCategory category = new ServiceCategory();
        category.setName(req.getName());
        category.setDescription(req.getDescription());
        category.setIsActive(true);
        category.setCreatedAt(LocalDateTime.now());

        if (req.getParentId() != null) {
            ServiceCategory parent = serviceCategoryRepository.findById(req.getParentId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy hình thức kinh doanh"));
            category.setParent(parent);
        }

        category.setProvider(req.getProviderId());

        return toProviderDTO(serviceCategoryRepository.save(category));
    }

    public ServiceCategoryProviderResponseDTO updateCategory(Long id, UpdateCategoryRequest req) {
        ServiceCategory cat = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));

        cat.setName(req.getName());
        cat.setDescription(req.getDescription());

        return toProviderDTO(serviceCategoryRepository.save(cat));
    }

    public void deleteCategory(Long id) {
        serviceCategoryRepository.deleteById(id);
    }

    public String delete(Long id) {
        ServiceCategory category = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));

        Long partnerCount = providerClient.countProvidersByServiceCategory(id);

        if (partnerCount != null && partnerCount > 0) {
            throw new RuntimeException(
                    "Không thể xóa vì đang có nhà cung cấp kinh doanh loại dịch vụ này");
        }

        serviceCategoryRepository.delete(category);
        return "Xóa loại dịch vụ thành công";
    }

    // ================================================
    // ====== INTERNAL — dùng cho Feign search_service =
    // ================================================

    /**
     * Lấy danh sách category theo nhiều providerId.
     * Dùng cho Feign call từ search_service.
     */
    public List<ServiceCategoryProviderDTO> getCategoriesByProviderIds(List<Long> providerIds) {
        return serviceCategoryRepository
                .findByProviderIn(providerIds) // ← query theo field provider (Long)
                .stream()
                .map(c -> ServiceCategoryProviderDTO.builder()
                        .categoryId(c.getCategoryId())
                        .providerId(c.getProvider())
                        .parentId(c.getParent() != null
                                ? c.getParent().getCategoryId()
                                : null)
                        .name(c.getName())
                        .build())
                .toList();
    }

    // ── Mapper nội bộ ──────────────────────────────────────────────────────────

    private ServiceCategoryProviderResponseDTO toProviderDTO(ServiceCategory c) {
        return ServiceCategoryProviderResponseDTO.builder()
                .categoryId(c.getCategoryId())
                .parentId(c.getParent() != null ? c.getParent().getCategoryId() : null)
                .providerId(c.getProvider())
                .name(c.getName())
                .description(c.getDescription())
                .isActive(c.getIsActive())
                .createdAt(c.getCreatedAt())
                .build();
    }
}
