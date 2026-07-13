package com.service_service.service;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.service_service.dto.PublicCategorySearchDTO;
import com.service_service.dto.PublicPackageSearchDTO;
import com.service_service.entity.ServiceCategory;
import com.service_service.entity.ServiceImage;
import com.service_service.entity.ServicePackage;
import com.service_service.entity.ServicePackageImage;
import com.service_service.repository.ServiceCategoryRepository;
import com.service_service.repository.ServicePackageRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServicePublicSearchService {

    private final ServiceCategoryRepository serviceCategoryRepository;
    private final ServicePackageRepository servicePackageRepository;

    @Transactional(readOnly = true)
    public List<PublicCategorySearchDTO> getActiveCategories() {
        return serviceCategoryRepository.findAll()
                .stream()
                .filter(category -> Boolean.TRUE.equals(category.getIsActive()))
                .map(this::toCategoryDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PublicPackageSearchDTO> searchPackages(String keyword, Long categoryId) {
        String searchKeyword = keyword == null ? "" : keyword.trim();

        return servicePackageRepository
                .searchPublicPackages(searchKeyword, categoryId, PageRequest.of(0, 40))
                .stream()
                .map(this::toPackageDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PublicPackageSearchDTO> getPackagesByProviderIds(List<Long> providerIds) {
        if (providerIds == null || providerIds.isEmpty()) {
            return List.of();
        }

        return servicePackageRepository
                .findPublicPackagesByProviderIds(providerIds)
                .stream()
                .map(this::toPackageDTO)
                .toList();
    }

    private PublicCategorySearchDTO toCategoryDTO(ServiceCategory category) {
        return PublicCategorySearchDTO.builder()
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
                .providerId(category.getProvider())
                .build();
    }

    private PublicPackageSearchDTO toPackageDTO(ServicePackage pkg) {

        Long serviceId = null;
        String serviceName = null;
        String serviceDescription = null;
        String serviceImageUrl = null;

        Long serviceBookingCount = 0L;
        Long serviceRatingCount = 0L;
        java.math.BigDecimal serviceRatingAvg = java.math.BigDecimal.ZERO;

        Long categoryId = null;
        String categoryName = null;
        Long categoryProviderId = null;
        Long parentCategoryId = null;
        String parentCategoryName = null;

        if (pkg.getService() != null) {

            com.service_service.entity.Service service = pkg.getService();

            serviceId = service.getServiceId();
            serviceName = service.getName();

            serviceDescription = firstNotBlank(
                    service.getShortDescription(),
                    service.getDescription());

            serviceImageUrl = getServiceImageUrl(pkg);

            /*
             * Thống kê lấy từ Service,
             * không lấy từ ServicePackage.
             */
            serviceBookingCount = service.getBookingCount() != null
                    ? service.getBookingCount()
                    : 0L;

            serviceRatingCount = service.getRatingCount() != null
                    ? service.getRatingCount()
                    : 0L;

            serviceRatingAvg = service.getRatingAvg() != null
                    ? service.getRatingAvg()
                    : java.math.BigDecimal.ZERO;

            ServiceCategory category = service.getCategory();

            if (category != null) {
                categoryId = category.getCategoryId();
                categoryName = category.getName();
                categoryProviderId = category.getProvider();

                if (category.getParent() != null) {
                    parentCategoryId = category.getParent().getCategoryId();

                    parentCategoryName = category.getParent().getName();
                }
            }
        }

        String packageImageUrl = getPackageImageUrl(pkg);

        String finalImageUrl = firstNotBlank(
                packageImageUrl,
                serviceImageUrl);

        return PublicPackageSearchDTO.builder()
                .packageId(pkg.getPackageId())
                .name(pkg.getName())
                .description(pkg.getDescription())
                .basePrice(pkg.getBasePrice())
                .durationMinutes(pkg.getDurationMinutes())
                .unit(pkg.getUnit())
                .providerId(pkg.getProviderId())

                .serviceId(serviceId)
                .serviceName(serviceName)
                .serviceDescription(serviceDescription)
                .serviceImageUrl(serviceImageUrl)

                .categoryId(categoryId)
                .categoryName(categoryName)
                .categoryProviderId(categoryProviderId)
                .parentCategoryId(parentCategoryId)
                .parentCategoryName(parentCategoryName)

                .imageUrl(finalImageUrl)

                /*
                 * Thống kê của Service.
                 */
                .serviceBookingCount(serviceBookingCount)
                .serviceRatingCount(serviceRatingCount)
                .serviceRatingAvg(serviceRatingAvg)

                .build();
    }

    private String getServiceImageUrl(ServicePackage pkg) {
        if (pkg.getService() == null) {
            return null;
        }

        String directImageUrl = pkg.getService().getImageUrl();

        if (isNotBlank(directImageUrl)) {
            return directImageUrl;
        }

        if (pkg.getService().getImages() != null
                && !pkg.getService().getImages().isEmpty()) {
            ServiceImage firstImage = pkg.getService().getImages().get(0);

            if (firstImage != null && isNotBlank(firstImage.getImageUrl())) {
                return firstImage.getImageUrl();
            }
        }

        return null;
    }

    private String getPackageImageUrl(ServicePackage pkg) {
        if (pkg.getImages() != null && !pkg.getImages().isEmpty()) {
            ServicePackageImage firstImage = pkg.getImages().get(0);

            if (firstImage != null && isNotBlank(firstImage.getImageUrl())) {
                return firstImage.getImageUrl();
            }
        }

        return null;
    }

    private String firstNotBlank(String... values) {
        if (values == null) {
            return null;
        }

        for (String value : values) {
            if (isNotBlank(value)) {
                return value;
            }
        }

        return null;
    }

    private boolean isNotBlank(String value) {
        return value != null && !value.isBlank();
    }
}
