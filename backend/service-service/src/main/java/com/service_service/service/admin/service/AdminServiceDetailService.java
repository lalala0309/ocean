package com.service_service.service.admin.service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.service_service.client.AuthClient;
import com.service_service.client.ProviderClient;
import com.service_service.client.ReviewClient;
import com.service_service.dto.ServicePackageDiscountResponseDTO;
import com.service_service.dto.admin.service.AdminServiceDetailResponseDTO;
import com.service_service.dto.admin.service.AdminServiceReviewPageResponseDTO;
import com.service_service.entity.ServiceCategory;
import com.service_service.entity.ServicePackage;
import com.service_service.repository.ServiceImageRepository;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.repository.ServiceRepository;
import com.service_service.service.ServicePackageDiscountService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminServiceDetailService {

    private final ServiceRepository serviceRepository;

    private final ServiceImageRepository serviceImageRepository;

    private final ServicePackageRepository servicePackageRepository;

    private final ServicePackageDiscountService servicePackageDiscountService;

    private final ProviderClient providerClient;

    private final ReviewClient reviewAdminClient;

    private final AuthClient authAdminClient;

    @Transactional(readOnly = true)
    public AdminServiceDetailResponseDTO getDetail(
            Long serviceId) {
        com.service_service.entity.Service service = serviceRepository
                .findById(serviceId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy dịch vụ có ID: "
                                + serviceId));

        ServiceCategory category = service.getCategory();

        List<com.service_service.entity.ServiceImage> images = serviceImageRepository
                .findByService_ServiceIdOrderBySortOrderAsc(
                        serviceId);

        List<ServicePackage> packages = servicePackageRepository
                .findByService_ServiceIdOrderByCreatedAtAsc(
                        serviceId);

        List<AdminServiceDetailResponseDTO.DiscountInfo> discounts = loadDiscounts(
                serviceId,
                packages);

        Long providerId = category != null
                ? category.getProvider()
                : null;

        AdminServiceDetailResponseDTO.ProviderInfo provider = loadProvider(
                providerId);

        return AdminServiceDetailResponseDTO
                .builder()
                .service(
                        toServiceInfo(
                                service))
                .category(
                        toCategoryInfo(
                                category))
                .images(
                        images.stream()
                                .map(
                                        this::toImageInfo)
                                .toList())
                .packages(
                        packages.stream()
                                .map(
                                        this::toPackageInfo)
                                .toList())
                .discounts(
                        discounts)
                .provider(
                        provider)
                .build();
    }

    @Transactional(readOnly = true)
    public AdminServiceReviewPageResponseDTO getReviews(
            Long serviceId,
            Integer rating,
            Long packageId,
            Boolean hasImages,
            Integer page,
            Integer size) {
        if (!serviceRepository
                .existsById(
                        serviceId)) {
            throw new RuntimeException(
                    "Không tìm thấy dịch vụ có ID: "
                            + serviceId);
        }

        int safePage = safePage(page);

        int safeSize = safeSize(size);

        AdminServiceReviewPageResponseDTO response = reviewAdminClient
                .getServiceReviews(
                        serviceId,
                        rating,
                        packageId,
                        Boolean.TRUE.equals(
                                hasImages),
                        safePage,
                        safeSize);

        if (response == null
                || response.getContent() == null) {
            return AdminServiceReviewPageResponseDTO
                    .builder()
                    .content(
                            List.of())
                    .page(
                            safePage)
                    .size(
                            safeSize)
                    .totalElements(
                            0L)
                    .totalPages(
                            0)
                    .build();
        }

        Map<Long, String> userNameMap = loadUserNames(
                response.getContent());

        Map<Long, String> packageNameMap = servicePackageRepository
                .findByService_ServiceIdOrderByCreatedAtAsc(
                        serviceId)
                .stream()
                .filter(
                        item -> item.getPackageId() != null)
                .collect(
                        Collectors.toMap(
                                ServicePackage::getPackageId,
                                item -> item.getName() != null
                                        ? item.getName()
                                        : "",
                                (
                                        oldValue,
                                        newValue) -> oldValue));

        List<AdminServiceReviewPageResponseDTO.ReviewInfo> enriched = response.getContent()
                .stream()
                .map(
                        review -> AdminServiceReviewPageResponseDTO.ReviewInfo
                                .builder()
                                .reviewId(
                                        review.getReviewId())
                                .bookingId(
                                        review.getBookingId())
                                .userId(
                                        review.getUserId())
                                .reviewerName(
                                        userNameMap.get(
                                                review.getUserId()))
                                .providerId(
                                        review.getProviderId())
                                .serviceId(
                                        review.getServiceId())
                                .packageId(
                                        review.getPackageId())
                                .packageName(
                                        review.getPackageId() != null
                                                ? packageNameMap.get(
                                                        review.getPackageId())
                                                : null)
                                .rating(
                                        review.getRating())
                                .comment(
                                        review.getComment())
                                .helpfulCount(
                                        review.getHelpfulCount())
                                .createdAt(
                                        review.getCreatedAt())
                                .updatedAt(
                                        review.getUpdatedAt())
                                .images(
                                        review.getImages() != null
                                                ? review.getImages()
                                                : List.of())
                                .reply(
                                        review.getReply())
                                .build())
                .toList();

        response.setContent(
                enriched);

        return response;
    }

    private AdminServiceDetailResponseDTO.ServiceInfo toServiceInfo(
            com.service_service.entity.Service service) {
        return AdminServiceDetailResponseDTO.ServiceInfo
                .builder()
                .serviceId(
                        service.getServiceId())
                .categoryId(
                        service.getCategory() != null
                                ? service
                                        .getCategory()
                                        .getCategoryId()
                                : null)
                .name(
                        service.getName())
                .description(
                        service.getDescription())
                .shortDescription(
                        service.getShortDescription())
                .steps(
                        service.getSteps())
                .notes(
                        service.getNotes())
                .policy(
                        service.getPolicy())
                .condition(
                        service.getCondition())
                .imageUrl(
                        service.getImageUrl())
                .isActive(
                        service.getIsActive())
                .bookingCount(
                        safeLong(
                                service.getBookingCount()))
                .rating1Count(
                        safeLong(
                                service.getRating1Count()))
                .rating2Count(
                        safeLong(
                                service.getRating2Count()))
                .rating3Count(
                        safeLong(
                                service.getRating3Count()))
                .rating4Count(
                        safeLong(
                                service.getRating4Count()))
                .rating5Count(
                        safeLong(
                                service.getRating5Count()))
                .ratingAvg(
                        safeDecimal(
                                service.getRatingAvg()))
                .ratingCount(
                        safeLong(
                                service.getRatingCount()))
                .ratingSum(
                        safeLong(
                                service.getRatingSum()))
                .createdAt(
                        service.getCreatedAt())
                .updatedAt(
                        service.getUpdatedAt())
                .build();
    }

    private AdminServiceDetailResponseDTO.CategoryInfo toCategoryInfo(
            ServiceCategory category) {
        if (category == null) {
            return null;
        }

        ServiceCategory parent = category.getParent();

        AdminServiceDetailResponseDTO.ParentCategoryInfo parentInfo = parent == null
                ? null
                : AdminServiceDetailResponseDTO.ParentCategoryInfo
                        .builder()
                        .categoryId(
                                parent.getCategoryId())
                        .name(
                                parent.getName())
                        .description(
                                parent.getDescription())
                        .isActive(
                                parent.getIsActive())
                        .build();

        return AdminServiceDetailResponseDTO.CategoryInfo
                .builder()
                .categoryId(
                        category.getCategoryId())
                .parentId(
                        parent != null
                                ? parent.getCategoryId()
                                : null)
                .name(
                        category.getName())
                .description(
                        category.getDescription())
                .isActive(
                        category.getIsActive())
                .providerId(
                        category.getProvider())
                .createdAt(
                        category.getCreatedAt())
                .parent(
                        parentInfo)
                .build();
    }

    private AdminServiceDetailResponseDTO.ServiceImageInfo toImageInfo(
            com.service_service.entity.ServiceImage image) {
        return AdminServiceDetailResponseDTO.ServiceImageInfo
                .builder()
                .imageId(
                        image.getImageId())
                .serviceId(
                        image.getService() != null
                                ? image
                                        .getService()
                                        .getServiceId()
                                : null)
                .imageUrl(
                        image.getImageUrl())
                .caption(
                        image.getCaption())
                .sortOrder(
                        image.getSortOrder())
                .createdAt(
                        image.getCreatedAt())
                .build();
    }

    private AdminServiceDetailResponseDTO.ServicePackageInfo toPackageInfo(
            ServicePackage item) {
        return AdminServiceDetailResponseDTO.ServicePackageInfo
                .builder()
                .packageId(
                        item.getPackageId())
                .serviceId(
                        item.getService() != null
                                ? item
                                        .getService()
                                        .getServiceId()
                                : null)
                .providerId(
                        item.getProviderId())
                .name(
                        item.getName())
                .description(
                        item.getDescription())
                .basePrice(
                        item.getBasePrice())
                .durationMinutes(
                        item.getDurationMinutes())
                .unit(
                        item.getUnit())
                .isActive(
                        item.getIsActive())
                .bookingCount(
                        safeLong(
                                item.getBookingCount()))
                .rating1Count(
                        safeLong(
                                item.getRating1Count()))
                .rating2Count(
                        safeLong(
                                item.getRating2Count()))
                .rating3Count(
                        safeLong(
                                item.getRating3Count()))
                .rating4Count(
                        safeLong(
                                item.getRating4Count()))
                .rating5Count(
                        safeLong(
                                item.getRating5Count()))
                .ratingAvg(
                        safeDecimal(
                                item.getRatingAvg()))
                .ratingCount(
                        safeLong(
                                item.getRatingCount()))
                .ratingSum(
                        safeLong(
                                item.getRatingSum()))
                .createdAt(
                        item.getCreatedAt())
                .updatedAt(
                        item.getUpdatedAt())
                .build();
    }

    private List<AdminServiceDetailResponseDTO.DiscountInfo> loadDiscounts(
            Long serviceId,
            List<ServicePackage> packages) {
        Map<Long, ServicePackageDiscountResponseDTO> unique = new LinkedHashMap<>();

        List<ServicePackageDiscountResponseDTO> serviceDiscounts = servicePackageDiscountService
                .getByServiceId(
                        serviceId);

        for (ServicePackageDiscountResponseDTO item : serviceDiscounts) {
            if (item.getPackageDiscountId() != null) {
                unique.put(
                        item.getPackageDiscountId(),
                        item);
            }
        }

        for (ServicePackage servicePackage : packages) {
            List<ServicePackageDiscountResponseDTO> packageDiscounts = servicePackageDiscountService
                    .getByPackageId(
                            servicePackage
                                    .getPackageId());

            for (ServicePackageDiscountResponseDTO item : packageDiscounts) {
                if (item.getPackageDiscountId() != null) {
                    unique.putIfAbsent(
                            item.getPackageDiscountId(),
                            item);
                }
            }
        }

        return unique.values()
                .stream()
                .map(
                        this::toDiscountInfo)
                .toList();
    }

    private AdminServiceDetailResponseDTO.DiscountInfo toDiscountInfo(
            ServicePackageDiscountResponseDTO item) {
        return AdminServiceDetailResponseDTO.DiscountInfo
                .builder()
                .packageDiscountId(
                        item.getPackageDiscountId())
                .packageId(
                        item.getPackageId())
                .serviceId(
                        item.getServiceId())
                .discountType(
                        item.getDiscountType() != null
                                ? item
                                        .getDiscountType()
                                        .name()
                                : null)
                .value(
                        item.getValue())
                .startAt(
                        item.getStartAt())
                .endAt(
                        item.getEndAt())
                .isActive(
                        item.getIsActive())
                .scope(
                        item.getScope() != null
                                ? item
                                        .getScope()
                                        .name()
                                : null)
                .createdAt(
                        item.getCreatedAt())
                .build();
    }

    private AdminServiceDetailResponseDTO.ProviderInfo loadProvider(
            Long providerId) {
        if (providerId == null) {
            return null;
        }

        try {
            return providerClient
                    .getAdminProviderDetail(
                            providerId);
        } catch (Exception error) {
            return null;
        }
    }

    private Map<Long, String> loadUserNames(
            List<AdminServiceReviewPageResponseDTO.ReviewInfo> reviews) {
        List<Long> userIds = reviews.stream()
                .map(
                        AdminServiceReviewPageResponseDTO.ReviewInfo::getUserId)
                .filter(
                        Objects::nonNull)
                .distinct()
                .toList();

        if (userIds.isEmpty()) {
            return Map.of();
        }

        try {
            List<AuthClient.BasicUserInfo> users = authAdminClient
                    .getBasicUsers(
                            userIds);

            if (users == null) {
                return Map.of();
            }

            return users.stream()
                    .filter(
                            user -> user.getAuthId() != null)
                    .collect(
                            Collectors.toMap(
                                    AuthClient.BasicUserInfo::getAuthId,

                                    user -> user.getFullName() != null
                                            ? user.getFullName()
                                            : "",

                                    (
                                            oldValue,
                                            newValue) -> oldValue));

        } catch (Exception error) {
            return Map.of();
        }
    }

    private int safePage(
            Integer page) {
        if (page == null) {
            return 0;
        }

        return Math.max(
                0,
                page);
    }

    private int safeSize(
            Integer size) {
        if (size == null) {
            return 10;
        }

        return Math.max(
                1,
                Math.min(
                        size,
                        100));
    }

    private Long safeLong(
            Long value) {
        return value != null
                ? value
                : 0L;
    }

    private BigDecimal safeDecimal(
            BigDecimal value) {
        return value != null
                ? value
                : BigDecimal.ZERO;
    }
}
