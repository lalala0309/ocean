package com.service_service.service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.service_service.dto.ServiceDiscountSourceDTO;
import com.service_service.dto.ServiceDiscountSummaryDTO;
import com.service_service.repository.ServiceRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServiceHomeDiscountService {

    private static final int DEFAULT_LIMIT = 6;
    private static final int MAX_LIMIT = 20;

    private final ServiceRepository serviceRepository;
    private final ServicePackageDiscountService discountService;

    @Transactional(readOnly = true)
    public List<ServiceDiscountSourceDTO> getRandomDiscountedServices(
            Integer requestedLimit,
            List<Long> excludedServiceIds) {

        int limit = normalizeLimit(requestedLimit);

        Set<Long> excludedIds = excludedServiceIds == null
                ? Collections.emptySet()
                : new HashSet<>(
                        excludedServiceIds.stream()
                                .filter(Objects::nonNull)
                                .toList());

        List<com.service_service.entity.Service> services = new ArrayList<>(serviceRepository.findAll());

        /*
         * Trộn danh sách để mỗi lần tải Home có thể trả về
         * một nhóm dịch vụ giảm giá khác nhau.
         */
        Collections.shuffle(services);

        return services.stream()
                .filter(Objects::nonNull)
                .filter(service -> service.getServiceId() != null)
                .filter(service -> !excludedIds.contains(service.getServiceId()))
                .filter(service -> Boolean.TRUE.equals(service.getIsActive()))
                .filter(service -> service.getCategory() != null)
                .filter(service -> Boolean.TRUE.equals(
                        service.getCategory().getIsActive()))
                .filter(service -> service.getCategory().getProvider() != null)
                .map(this::toDiscountSource)
                .filter(Objects::nonNull)
                .limit(limit)
                .toList();
    }

    private ServiceDiscountSourceDTO toDiscountSource(
            com.service_service.entity.Service service) {

        ServiceDiscountSummaryDTO summary = discountService.getServiceDiscountSummary(
                service.getServiceId());

        if (summary == null
                || !Boolean.TRUE.equals(summary.getHasDiscount())
                || summary.getOriginalMinPrice() == null
                || summary.getDiscountedMinPrice() == null
                || summary.getDiscountedMinPrice()
                        .compareTo(summary.getOriginalMinPrice()) >= 0) {

            return null;
        }

        return ServiceDiscountSourceDTO.builder()
                .serviceId(service.getServiceId())

                /*
                 * providerId nằm trong ServiceCategory,
                 * không nằm trực tiếp trong Service.
                 */
                .providerId(
                        service.getCategory().getProvider())

                .categoryId(
                        service.getCategory().getCategoryId())

                .serviceName(service.getName())

                .categoryName(
                        service.getCategory().getName())

                .imageUrl(service.getImageUrl())

                .shortDescription(
                        service.getShortDescription())

                .bookingCount(
                        service.getBookingCount() != null
                                ? service.getBookingCount()
                                : 0L)

                .ratingCount(
                        service.getRatingCount() != null
                                ? service.getRatingCount()
                                : 0L)

                .ratingAvg(
                        service.getRatingAvg())

                .hasDiscount(true)

                .discountScope(
                        summary.getDiscountScope() != null
                                ? summary.getDiscountScope().name()
                                : null)

                .discountType(
                        summary.getDiscountType() != null
                                ? summary.getDiscountType().name()
                                : null)

                .discountValue(
                        summary.getDiscountValue())

                .originalMinPrice(
                        summary.getOriginalMinPrice())

                .discountedMinPrice(
                        summary.getDiscountedMinPrice())

                .build();
    }

    private int normalizeLimit(
            Integer requestedLimit) {

        if (requestedLimit == null
                || requestedLimit <= 0) {
            return DEFAULT_LIMIT;
        }

        return Math.min(
                requestedLimit,
                MAX_LIMIT);
    }
}
