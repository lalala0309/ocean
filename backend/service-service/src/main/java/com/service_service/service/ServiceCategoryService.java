package com.service_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.service_service.client.ProviderClient;
import com.service_service.dto.CreateCategoryRequest;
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

    /*
     * Lấy danh sách loại dịch vụ
     */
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

    /*
     * Lấy chi tiết loại dịch vụ theo ID
     */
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

    /*
     * Thêm loại dịch vụ (dành cho admin)
     */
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

    /*
     * Cập nhật loại dịch vụ (dành cho admin)
     */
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

    /*
     * Bật / Tắt trạng thái
     */
    public String changeStatus(Long id) {
        ServiceCategory category = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));
        category.setIsActive(!Boolean.TRUE.equals(category.getIsActive()));
        serviceCategoryRepository.save(category);
        return "Cập nhật trạng thái thành công";
    }

    /*
     * Lấy danh sách loại dịch vụ của provider (dành cho provider)
     */
    public List<ServiceCategoryProviderResponseDTO> getCategoriesByProvider(Long providerId) {
        return serviceCategoryRepository
                .findByProviderAndIsActiveTrue(providerId)
                .stream()
                .map(this::toProviderDTO)
                .collect(Collectors.toList());
    }

    /*
     * Tạo loại dịch vụ mới (dành cho provider)
     * - parentId = service_category_id (hình thức kinh doanh làm cha)
     * - provider = profile_id của nhà cung cấp
     */
    public ServiceCategoryProviderResponseDTO createCategory(CreateCategoryRequest req) {
        ServiceCategory category = new ServiceCategory();
        category.setName(req.getName());
        category.setDescription(req.getDescription());
        category.setIsActive(true);
        category.setCreatedAt(LocalDateTime.now());

        // Gắn parent = hình thức kinh doanh (service_category_id)
        if (req.getParentId() != null) {
            ServiceCategory parent = serviceCategoryRepository.findById(req.getParentId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy hình thức kinh doanh"));
            category.setParent(parent);
        }

        // Gắn provider_id = profile_id của nhà cung cấp
        category.setProvider(req.getProviderId());

        return toProviderDTO(serviceCategoryRepository.save(category));
    }

    /*
     * Cập nhật loại dịch vụ (dành cho provider)
     * - Chỉ cho sửa name và description
     */
    public ServiceCategoryProviderResponseDTO updateCategory(Long id, UpdateCategoryRequest req) {
        ServiceCategory cat = serviceCategoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));

        cat.setName(req.getName());
        cat.setDescription(req.getDescription());

        return toProviderDTO(serviceCategoryRepository.save(cat));
    }

    /*
     * Xóa loại dịch vụ (dành cho provider)
     */
    public void deleteCategory(Long id) {
        serviceCategoryRepository.deleteById(id);
    }

    // ── Mapper nội bộ ──────────────────────────────────────────────────────────

    private ServiceCategoryProviderResponseDTO toProviderDTO(ServiceCategory c) {
        return ServiceCategoryProviderResponseDTO.builder()
                .categoryId(c.getCategoryId())
                // parent trong entity là object ServiceCategory → lấy getId
                .parentId(c.getParent() != null ? c.getParent().getCategoryId() : null)
                // provider trong entity là Long trực tiếp
                .providerId(c.getProvider())
                .name(c.getName())
                .description(c.getDescription())
                .isActive(c.getIsActive())
                .createdAt(c.getCreatedAt())
                .build();
    }

    /*
     * Xóa loại dịch vụ
     */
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
}
