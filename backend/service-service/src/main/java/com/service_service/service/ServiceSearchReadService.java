
package com.service_service.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.HashMap;
import java.util.Comparator;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.service_service.dto.ServiceBookingCountDTO;
import com.service_service.dto.ServiceDiscountSummaryDTO;
import com.service_service.dto.ServiceResponseDTO;
import com.service_service.dto.ServiceSearchSuggestionDTO;
import com.service_service.entity.ServiceCategory;
import com.service_service.repository.ServiceRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ServiceSearchReadService {

    private static final int QUERY_BATCH_SIZE = 200;

    private final ServiceRepository serviceRepository;

    private final ServicePackageDiscountService discountService;

    // =====================================================
    // NGUỒN GỢI Ý TÌM KIẾM
    // =====================================================

    @Transactional(readOnly = true)
    public List<ServiceSearchSuggestionDTO>
    getSuggestionSources() {

        return serviceRepository
                .findSearchSuggestionSources();
    }

    // =====================================================
    // LẤY DỮ LIỆU DỊCH VỤ PHỤC VỤ TÌM KIẾM
    // =====================================================

    @Transactional(readOnly = true)
    public List<ServiceResponseDTO> getSearchDetails(
            List<Long> serviceIds
    ) {

        if (serviceIds == null || serviceIds.isEmpty()) {
            return List.of();
        }

        long startedAt = System.nanoTime();

        List<Long> validIds = serviceIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        List<ServiceResponseDTO> results =
                new ArrayList<>();

        for (
                int start = 0;
                start < validIds.size();
                start += QUERY_BATCH_SIZE
        ) {

            int end = Math.min(
                    start + QUERY_BATCH_SIZE,
                    validIds.size()
            );

            List<Long> batchIds =
                    validIds.subList(start, end);

            // =============================================
            // 1. LẤY DỊCH VỤ VÀ DANH MỤC
            // =============================================

            List<com.service_service.entity.Service> services =
                    serviceRepository
                            .findActiveSearchServicesByIds(
                                    batchIds
                            );

            if (services.isEmpty()) {
                continue;
            }

            List<Long> activeIds = services.stream()
                    .map(
                            com.service_service.entity.Service
                                    ::getServiceId
                    )
                    .toList();

            // =============================================
            // 2. TÍNH GIÁ TOÀN BỘ DỊCH VỤ THEO LÔ
            // =============================================

            Map<Long, ServiceDiscountSummaryDTO> summaries =
                    discountService
                            .getServiceDiscountSummaries(
                                    activeIds
                            );

            // =============================================
            // 3. CHUYỂN ĐỔI DTO NHẸ
            // =============================================

            for (com.service_service.entity.Service service
                    : services) {

                results.add(
                        toSearchDTO(
                                service,
                                summaries.get(
                                        service.getServiceId()
                                )
                        )
                );
            }
        }

        log.info(
                "Search details: requested={}, returned={}, elapsedMs={}",
                validIds.size(),
                results.size(),
                (System.nanoTime() - startedAt)
                        / 1_000_000
        );

        return results;
    }

    // =====================================================
    // DTO PHỤC VỤ TRANG KẾT QUẢ TÌM KIẾM
    // =====================================================

    private ServiceResponseDTO toSearchDTO(
            com.service_service.entity.Service service,
            ServiceDiscountSummaryDTO summary
    ) {

        ServiceCategory category =
                service.getCategory();

        boolean hasDiscount =
                summary != null
                        && Boolean.TRUE.equals(
                                summary.getHasDiscount()
                        );

        return ServiceResponseDTO.builder()

                .serviceId(service.getServiceId())

                .providerId(
                        category != null
                                ? category.getProvider()
                                : null
                )

                .categoryId(
                        category != null
                                ? category.getCategoryId()
                                : null
                )

                .categoryName(
                        category != null
                                ? category.getName()
                                : null
                )

                .parentCategoryId(
                        category != null
                                && category.getParent() != null
                                ? category.getParent()
                                        .getCategoryId()
                                : null
                )

                .parentCategoryName(
                        category != null
                                && category.getParent() != null
                                ? category.getParent()
                                        .getName()
                                : null
                )

                .name(service.getName())

                .imageUrl(service.getImageUrl())

                .shortDescription(
                        service.getShortDescription()
                )

                .bookingCount(
                        service.getBookingCount() != null
                                ? service.getBookingCount()
                                : 0L
                )

                .ratingCount(
                        service.getRatingCount() != null
                                ? service.getRatingCount()
                                : 0L
                )

                .ratingAvg(
                        service.getRatingAvg() != null
                                ? service.getRatingAvg()
                                : BigDecimal.ZERO
                )

                .hasDiscount(hasDiscount)

                .discountScope(
                        hasDiscount
                                && summary.getDiscountScope() != null
                                ? summary.getDiscountScope().name()
                                : null
                )

                .discountType(
                        hasDiscount
                                && summary.getDiscountType() != null
                                ? summary.getDiscountType().name()
                                : null
                )

                .discountValue(
                        hasDiscount
                                ? summary.getDiscountValue()
                                : null
                )

                .originalMinPrice(
                        summary != null
                                ? summary.getOriginalMinPrice()
                                : null
                )

                .discountedMinPrice(
                        summary != null
                                ? summary.getDiscountedMinPrice()
                                : null
                )

                .discountEndAt(
                        hasDiscount
                                ? summary.getDiscountEndAt()
                                : null
                )

                .isActive(service.getIsActive())

                .build();
    }

    // =====================================================
    // LƯỢT ĐẶT DỊCH VỤ PHỤC VỤ MAP
    // =====================================================

    @Transactional(readOnly = true)
    public List<ServiceBookingCountDTO> getBookingCounts(
            List<Long> serviceIds
    ) {

        if (serviceIds == null || serviceIds.isEmpty()) {
            return List.of();
        }

        List<Long> validIds = serviceIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (validIds.isEmpty()) {
            return List.of();
        }

        List<ServiceBookingCountDTO> results =
                new ArrayList<>();

        final int bookingBatchSize = 500;

        for (
                int start = 0;
                start < validIds.size();
                start += bookingBatchSize
        ) {

            int end = Math.min(
                    start + bookingBatchSize,
                    validIds.size()
            );

            results.addAll(
                    serviceRepository
                            .findBookingCountsByServiceIds(
                                    validIds.subList(start, end)
                            )
            );
        }

        return results;
    }


        // =====================================================
        // LẤY DỊCH VỤ PHỤC VỤ TRANG HOME
        // =====================================================

        @Transactional(readOnly = true)
        public List<ServiceResponseDTO> getHomeCandidates(
                boolean discountOnly
        ) {

        // Chỉ lấy tối đa 48 dịch vụ ứng viên từ DB.
        var candidates = serviceRepository
                .findHomeCandidates(
                        discountOnly,
                        PageRequest.of(0, 48)
                );

        if (candidates.isEmpty()) {
                return List.of();
        }

        // Lấy danh sách ID dịch vụ.
        List<Long> serviceIds = candidates.stream()
                .map(
                        com.service_service.entity.Service
                                ::getServiceId
                )
                .toList();

        // Tận dụng logic truy vấn và tính giá theo lô.
        return getSearchDetails(serviceIds);
        }


    // =====================================================
    // HOME - LẤY DỊCH VỤ THEO TỪNG NHÓM
    // =====================================================

    @Transactional(readOnly = true)
    public List<ServiceResponseDTO> getPagedHomeCandidates(

            boolean discountOnly,

            boolean popularOnly,

            Long afterCount,

            Long afterId,

            int size
    ) {

        int safeSize = Math.max(
                1,
                Math.min(size, 100)
        );

        var candidates = serviceRepository
                .findPagedHomeCandidates(
                        discountOnly,
                        popularOnly,
                        afterCount,
                        afterId,
                        PageRequest.of(0, safeSize)
                );

        if (candidates.isEmpty()) {
            return List.of();
        }

        List<Long> serviceIds = candidates.stream()
                .map(
                        com.service_service.entity.Service
                                ::getServiceId
                )
                .toList();

        List<ServiceResponseDTO> details =
                getSearchDetails(serviceIds);

        // Giữ đúng thứ tự phân trang từ repository.
        Map<Long, ServiceResponseDTO> detailMap =
                new HashMap<>();

        for (ServiceResponseDTO item : details) {

            detailMap.put(
                    item.getServiceId(),
                    item
            );
        }

        List<ServiceResponseDTO> results =
                new ArrayList<>();

        for (Long serviceId : serviceIds) {

            ServiceResponseDTO detail =
                    detailMap.get(serviceId);

            if (detail != null) {

                results.add(detail);
            }
        }

        return results;
    }

}
