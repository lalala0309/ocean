package com.service_service.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.service_service.config.BusinessTime;
import com.service_service.dto.ServiceDiscountSummaryDTO;
import com.service_service.dto.ServiceImageDTO;
import com.service_service.dto.ServiceRecommendationDTO;
import com.service_service.dto.ServiceRequestDTO;
import com.service_service.dto.ServiceResponseDTO;
import com.service_service.entity.ServiceCategory;
import com.service_service.entity.ServicePackage;
import com.service_service.repository.ServiceCategoryRepository;
import com.service_service.repository.ServiceImageRepository;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.repository.ServiceRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServiceManagementService {

    private final ServiceRepository serviceRepository;

    // Đồng hồ nghiệp vụ giảm giá.
    private final BusinessTime businessTime;
    private final ServiceCategoryRepository serviceCategoryRepository;
    private final ServiceImageRepository serviceImageRepository;
    private final FileUploadService fileUploadService;
    private final ServicePackageRepository servicePackageRepository;
    private final ServicePackageDiscountService servicePackageDiscountService;

    // ── Lấy tất cả dịch vụ theo categoryId ───────────────────────────────────
    public List<ServiceResponseDTO> getServicesByCategory(Long categoryId) {
        return serviceRepository.findByCategory_CategoryId(categoryId)
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    // ── Lấy tất cả dịch vụ theo danh sách categoryIds (của một provider) ─────
    public List<ServiceResponseDTO> getServicesByCategoryIds(List<Long> categoryIds) {
        return serviceRepository.findByCategory_CategoryIdIn(categoryIds)
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    // ── Lấy chi tiết một dịch vụ ─────────────────────────────────────────────
    public ServiceResponseDTO getById(Long serviceId) {
        com.service_service.entity.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy dịch vụ"));
        return toDTO(service);
    }

    // ── Tạo dịch vụ mới ───────────────────────────────────────────────────────
    public ServiceResponseDTO create(ServiceRequestDTO req) {
        ServiceCategory category = serviceCategoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));

        com.service_service.entity.Service service = com.service_service.entity.Service.builder()
                .category(category)
                .name(req.getName())
                .shortDescription(req.getShortDescription())
                .description(req.getDescription())
                .steps(req.getSteps())
                .notes(req.getNotes())
                .policy(req.getPolicy())
                .condition(req.getCondition())
                .isActive(req.getIsActive() != null ? req.getIsActive() : true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        return toDTO(serviceRepository.save(service));
    }

    // ── Cập nhật dịch vụ ──────────────────────────────────────────────────────
    public ServiceResponseDTO update(Long serviceId, ServiceRequestDTO req) {
        com.service_service.entity.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy dịch vụ"));

        if (req.getCategoryId() != null) {
            ServiceCategory category = serviceCategoryRepository.findById(req.getCategoryId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy loại dịch vụ"));
            service.setCategory(category);
        }

        if (req.getName() != null)
            service.setName(req.getName());
        if (req.getShortDescription() != null)
            service.setShortDescription(req.getShortDescription());
        if (req.getDescription() != null)
            service.setDescription(req.getDescription());
        if (req.getSteps() != null)
            service.setSteps(req.getSteps());
        if (req.getNotes() != null)
            service.setNotes(req.getNotes());
        if (req.getPolicy() != null)
            service.setPolicy(req.getPolicy());
        if (req.getCondition() != null)
            service.setCondition(req.getCondition());
        if (req.getIsActive() != null)
            service.setIsActive(req.getIsActive());
        service.setUpdatedAt(LocalDateTime.now());

        return toDTO(serviceRepository.save(service));
    }

    // ── Xóa dịch vụ ──────────────────────────────────────────────────────────
    public void delete(Long serviceId) {
        if (!serviceRepository.existsById(serviceId)) {
            throw new RuntimeException("Không tìm thấy dịch vụ");
        }
        serviceRepository.deleteById(serviceId);
    }

    // ── Mapper ────────────────────────────────────────────────────────────────
    private ServiceResponseDTO toDTO(com.service_service.entity.Service s) {

        List<ServiceImageDTO> images = serviceImageRepository
                .findByService_ServiceIdOrderBySortOrderAsc(s.getServiceId())
                .stream()
                .map(img -> ServiceImageDTO.builder()
                        .imageId(img.getImageId())
                        .imageUrl(img.getImageUrl())
                        .build())
                .toList();

        Long providerId = s.getCategory() != null
                ? s.getCategory().getProvider()
                : null;

        System.out.println(
                "serviceId=" + s.getServiceId()
                        + ", categoryId=" + (s.getCategory() != null ? s.getCategory().getCategoryId() : null)
                        + ", providerId=" + providerId);

        ServiceDiscountSummaryDTO discountSummary = servicePackageDiscountService
                .getServiceDiscountSummary(
                        s.getServiceId());

        System.out.println(
                "[SERVICE DISCOUNT CHECK] serviceId="
                        + s.getServiceId()
                        + ", hasDiscount="
                        + discountSummary.getHasDiscount()
                        + ", discountEndAt="
                        + discountSummary.getDiscountEndAt());

        System.out.println(
                "DISCOUNT SUMMARY => serviceId="
                        + s.getServiceId()
                        + ", hasDiscount="
                        + discountSummary.getHasDiscount()
                        + ", originalMinPrice="
                        + discountSummary.getOriginalMinPrice()
                        + ", discountedMinPrice="
                        + discountSummary.getDiscountedMinPrice()
                        + ", discountType="
                        + discountSummary.getDiscountType()
                        + ", discountValue="
                        + discountSummary.getDiscountValue());

        return ServiceResponseDTO.builder()
                .serviceId(s.getServiceId())

                .providerId(
                        s.getCategory() != null
                                ? s.getCategory().getProvider()
                                : null)

                .categoryId(
                        s.getCategory() != null
                                ? s.getCategory().getCategoryId()
                                : null)

                .parentCategoryId(
                        s.getCategory() != null
                                && s.getCategory().getParent() != null
                                        ? s.getCategory()
                                                .getParent()
                                                .getCategoryId()
                                        : null)

                .parentCategoryName(
                        s.getCategory() != null
                                && s.getCategory().getParent() != null
                                        ? s.getCategory()
                                                .getParent()
                                                .getName()
                                        : null)

                .categoryName(
                        s.getCategory() != null
                                ? s.getCategory().getName()
                                : null)

                .name(s.getName())
                .imageUrl(s.getImageUrl())
                .images(images)

                .shortDescription(s.getShortDescription())
                .description(s.getDescription())
                .steps(s.getSteps())
                .notes(s.getNotes())
                .policy(s.getPolicy())
                .condition(s.getCondition())

                .bookingCount(
                        s.getBookingCount() != null
                                ? s.getBookingCount()
                                : 0L)

                .ratingCount(
                        s.getRatingCount() != null
                                ? s.getRatingCount()
                                : 0L)

                .ratingSum(
                        s.getRatingSum() != null
                                ? s.getRatingSum()
                                : 0L)

                .ratingAvg(
                        s.getRatingAvg() != null
                                ? s.getRatingAvg()
                                : java.math.BigDecimal.ZERO)

                .rating1Count(
                        s.getRating1Count() != null
                                ? s.getRating1Count()
                                : 0L)

                .rating2Count(
                        s.getRating2Count() != null
                                ? s.getRating2Count()
                                : 0L)

                .rating3Count(
                        s.getRating3Count() != null
                                ? s.getRating3Count()
                                : 0L)

                .rating4Count(
                        s.getRating4Count() != null
                                ? s.getRating4Count()
                                : 0L)

                .rating5Count(
                        s.getRating5Count() != null
                                ? s.getRating5Count()
                                : 0L)
                .hasDiscount(
                        Boolean.TRUE.equals(
                                discountSummary
                                        .getHasDiscount()))

                .discountScope(
                        discountSummary.getDiscountScope() != null
                                ? discountSummary
                                        .getDiscountScope()
                                        .name()
                                : null)

                .discountType(
                        discountSummary.getDiscountType() != null
                                ? discountSummary
                                        .getDiscountType()
                                        .name()
                                : null)

                .discountValue(
                        discountSummary.getDiscountValue())

                .originalMinPrice(
                        discountSummary.getOriginalMinPrice())

                .discountedMinPrice(
                        discountSummary.getDiscountedMinPrice())
                .discountEndAt(discountSummary.getDiscountEndAt())
                .isActive(s.getIsActive())
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    @Transactional
    public ServiceResponseDTO uploadThumbnail(Long serviceId, MultipartFile file, String authId) {
        com.service_service.entity.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy dịch vụ"));

        // Xóa file cũ nếu có
        if (service.getImageUrl() != null) {
            fileUploadService.delete(service.getImageUrl());
        }

        Long categoryId = service.getCategory().getCategoryId();
        String imageUrl = fileUploadService.saveThumbnail(file, authId, categoryId, serviceId);
        service.setImageUrl(imageUrl);
        service.setUpdatedAt(LocalDateTime.now());
        serviceRepository.save(service);
        return toDTO(service);
    }

    @Transactional
    public List<ServiceImageDTO> uploadImages(Long serviceId,
            List<MultipartFile> files,
            String authId) {
        com.service_service.entity.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy dịch vụ"));

        Long categoryId = service.getCategory().getCategoryId();

        // Lấy sortOrder hiện tại cao nhất
        List<com.service_service.entity.ServiceImage> existing = serviceImageRepository
                .findByService_ServiceIdOrderBySortOrderAsc(serviceId);
        int nextSort = existing.isEmpty() ? 1
                : existing.get(existing.size() - 1).getSortOrder() + 1;

        List<ServiceImageDTO> result = new ArrayList<>();
        for (MultipartFile file : files) {
            String url = fileUploadService.saveDetailImage(file, authId, categoryId, serviceId, nextSort);
            com.service_service.entity.ServiceImage image = com.service_service.entity.ServiceImage.builder()
                    .service(service)
                    .imageUrl(url)
                    .sortOrder(nextSort++)
                    .createdAt(LocalDateTime.now())
                    .build();
            serviceImageRepository.save(image);
            result.add(ServiceImageDTO.builder()
                    .imageId(image.getImageId())
                    .imageUrl(url)
                    .build());
        }
        return result;
    }

    /**
     * Xóa một ảnh chi tiết theo imageId — xóa DB + file vật lý
     */
    @Transactional
    public void deleteImage(Long serviceId, Long imageId) {
        com.service_service.entity.ServiceImage image = serviceImageRepository.findById(imageId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh"));
        if (!image.getService().getServiceId().equals(serviceId)) {
            throw new RuntimeException("Ảnh không thuộc dịch vụ này");
        }
        fileUploadService.delete(image.getImageUrl());
        serviceImageRepository.deleteById(imageId);
    }

    public List<ServiceResponseDTO> searchServices(
            String keyword,
            List<Long> categoryIds) {

        List<com.service_service.entity.Service> services;

        if (categoryIds != null && !categoryIds.isEmpty()) {
            services = serviceRepository.findByCategory_CategoryIdIn(categoryIds);
        } else {
            services = serviceRepository.findAll();
        }

        if (keyword != null && !keyword.isBlank()) {

            String kw = keyword.toLowerCase();

            services = services.stream()
                    .filter(s -> (s.getName() != null
                            && s.getName().toLowerCase().contains(kw))
                            ||
                            (s.getShortDescription() != null
                                    && s.getShortDescription().toLowerCase().contains(kw))
                            ||
                            (s.getDescription() != null
                                    && s.getDescription().toLowerCase().contains(kw)))
                    .toList();
        }

        return services.stream()
                .map(this::toDTO)
                .toList();
    }

    public List<ServiceResponseDTO> getServicesByIds(List<Long> ids) {

        return serviceRepository.findByServiceIdIn(ids)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    public List<ServiceResponseDTO> getServicesByProvider(Long providerId) {

        return serviceRepository.findByCategory_Provider(providerId)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    public List<ServiceRecommendationDTO> getRecommendationServicesByIds(
            List<Long> serviceIds) {
        if (serviceIds == null || serviceIds.isEmpty()) {
            return List.of();
        }

        List<com.service_service.entity.Service> services = serviceRepository.findByServiceIdIn(serviceIds);

        return services.stream()
                .map(service -> {

                    List<ServicePackage> packages = servicePackageRepository
                            .findByService_ServiceIdOrderByCreatedAtAsc(
                                    service.getServiceId());

                    return ServiceRecommendationDTO.builder()
                            .serviceId(service.getServiceId())
                            .serviceName(service.getName())
                            .description(service.getDescription())

                            .categoryId(
                                    service.getCategory() != null
                                            ? service.getCategory().getCategoryId()
                                            : null)

                            .categoryName(
                                    service.getCategory() != null
                                            ? service.getCategory().getName()
                                            : null)

                            .providerId(
                                    service.getCategory() != null
                                            ? service.getCategory().getProvider()
                                            : null)

                            .imageUrl(service.getImageUrl())

                            .bookingCount(service.getBookingCount())
                            .ratingCount(service.getRatingCount())
                            .ratingAvg(service.getRatingAvg())

                            .packages(
                                    packages.stream()
                                            .map(pkg -> ServiceRecommendationDTO.PackageDTO
                                                    .builder()
                                                    .packageId(
                                                            pkg.getPackageId())
                                                    .packageName(
                                                            pkg.getName())
                                                    .packageDescription(
                                                            pkg.getDescription())
                                                    .price(
                                                            pkg.getBasePrice())
                                                    .build())
                                            .toList())

                            .build();
                })
                .toList();
    }

    public List<ServiceRecommendationDTO> getRecommendationServices() {

        List<com.service_service.entity.Service> services = serviceRepository.findAll();

        System.out.println("Recommendation services size = " + services.size());

        return services.stream()
                .map(service -> {

                    List<ServicePackage> packages = servicePackageRepository.findByService_ServiceIdOrderByCreatedAtAsc(
                            service.getServiceId());

                    return ServiceRecommendationDTO.builder()
                            .serviceId(service.getServiceId())
                            .serviceName(service.getName())
                            .description(service.getDescription())
                            .categoryId(
                                    service.getCategory() != null
                                            ? service.getCategory().getCategoryId()
                                            : null)
                            .categoryName(
                                    service.getCategory() != null
                                            ? service.getCategory().getName()
                                            : null)
                            .providerId(
                                    service.getCategory() != null
                                            ? service.getCategory().getProvider()
                                            : null)

                            .imageUrl(service.getImageUrl())

                            .bookingCount(service.getBookingCount())
                            .ratingCount(service.getRatingCount())
                            .ratingAvg(service.getRatingAvg())

                            .packages(
                                    packages.stream()
                                            .map(pkg -> ServiceRecommendationDTO.PackageDTO.builder()
                                                    .packageId(pkg.getPackageId())
                                                    .packageName(pkg.getName())
                                                    .packageDescription(pkg.getDescription())
                                                    .price(pkg.getBasePrice())
                                                    .build())
                                            .toList())
                            .build();

                })
                .toList();
    }

    @Transactional
    public List<ServiceResponseDTO> getRandomDiscountedServices(
            Integer limit,
            List<Long> excludedServiceIds) {

        int safeLimit = limit == null
                ? 6
                : Math.max(1, Math.min(limit, 30));

        Set<Long> excludedIds = excludedServiceIds == null
                ? Set.of()
                : Set.copyOf(excludedServiceIds);

        /*
         * DISTINCT trong JPQL có thể vẫn tạo trùng trong một số trường hợp
         * do nhiều package và nhiều discount, nên tiếp tục khử trùng theo ID.
         */
        Map<Long, com.service_service.entity.Service> uniqueServices = new LinkedHashMap<>();

        for (com.service_service.entity.Service service : serviceRepository
                .findServicesHavingEffectiveDiscount(businessTime.now())) {

            if (service == null
                    || service.getServiceId() == null
                    || excludedIds.contains(service.getServiceId())) {
                continue;
            }

            uniqueServices.putIfAbsent(
                    service.getServiceId(),
                    service);
        }

        List<com.service_service.entity.Service> candidates = new ArrayList<>(uniqueServices.values());

        /*
         * Xáo trộn thật, không nhân bản dữ liệu giả.
         */
        Collections.shuffle(candidates);

        return candidates.stream()
                /*
                 * Kiểm tra lại bằng logic tính giá chuẩn.
                 * Tránh trường hợp discount tồn tại nhưng không làm giá giảm.
                 */
                .map(this::toDTO)
                .filter(dto -> Boolean.TRUE.equals(dto.getHasDiscount()))
                .filter(dto -> dto.getDiscountedMinPrice() != null)
                .limit(safeLimit)
                .toList();
    }
}
