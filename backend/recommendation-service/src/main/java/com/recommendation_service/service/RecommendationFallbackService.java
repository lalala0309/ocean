
package com.recommendation_service.service;

import com.recommendation_service.client.SearchServiceClient;

import com.recommendation_service.dto.HomeDiscoveryDTO;
import com.recommendation_service.dto.RecommendationResponseDTO;
import com.recommendation_service.dto.PersonalizedRecommendationPageDTO;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationFallbackService {

    private final SearchServiceClient searchServiceClient;


    // =====================================================
    // LOAD POPULAR SERVICES
    // =====================================================

    public List<RecommendationResponseDTO> getPopularServices(
            Long excludedServiceId,
            String reasonType
    ) {

        HomeDiscoveryDTO discovery =
                searchServiceClient.getHomeDiscovery();

        if (discovery == null || discovery.getServices() == null) {
            return List.of();
        }

        List<HomeDiscoveryDTO.ServiceItem> candidates =
                discovery.getServices()
                        .stream()
                        .filter(Objects::nonNull)
                        .filter(item -> item.getServiceId() != null)
                        .filter(item -> item.getProviderId() != null)
                        .filter(item ->
                                "ACTIVE".equalsIgnoreCase(
                                        item.getProviderAccountStatus()
                                )
                        )
                        .filter(item ->
                                !Objects.equals(
                                        item.getServiceId(),
                                        excludedServiceId
                                )
                        )
                        .filter(item ->
                                item.getOriginalMinPrice() != null ||
                                item.getMinPrice() != null
                        )
                        .sorted(
                                Comparator.comparingLong(
                                        (HomeDiscoveryDTO.ServiceItem item) ->
                                                item.getBookingCount() == null
                                                        ? 0L
                                                        : item.getBookingCount()
                                )
                                .reversed()
                                .thenComparing(
                                        item -> item.getRatingAvg() == null
                                                ? BigDecimal.ZERO
                                                : item.getRatingAvg(),
                                        Comparator.reverseOrder()
                                )
                                .thenComparing(
                                        HomeDiscoveryDTO.ServiceItem::getServiceId
                                )
                        )
                        .toList();


        // =================================================
        // ĐA DẠNG NHÀ CUNG CẤP
        // =================================================

        List<HomeDiscoveryDTO.ServiceItem> ordered =
                new ArrayList<>();

        Set<Long> seenProviders =
                new HashSet<>();

        Set<Long> seenServices =
                new HashSet<>();

        // Ưu tiên một dịch vụ từ mỗi nhà cung cấp.
        for (HomeDiscoveryDTO.ServiceItem item : candidates) {

            if (
                    !seenServices.contains(item.getServiceId()) &&
                    seenProviders.add(item.getProviderId())
            ) {

                ordered.add(item);

                seenServices.add(item.getServiceId());
            }
        }

        // Bổ sung các dịch vụ hợp lệ còn lại.
        for (HomeDiscoveryDTO.ServiceItem item : candidates) {

            if (seenServices.add(item.getServiceId())) {

                ordered.add(item);
            }
        }

        return ordered.stream()

                .map(item -> toResponse(item, reasonType))

                .toList();
    }


    // =====================================================
    // PHÂN TRANG GỢI Ý CHUNG
    // =====================================================

    public PersonalizedRecommendationPageDTO recommendForUser(
            int page,
            int size,
            String reasonType
    ) {

        int safePage = Math.max(page, 0);

        int safeSize = Math.min(
                Math.max(size, 1),
                20
        );

        List<RecommendationResponseDTO> items =
                getPopularServices(null, reasonType);

        long offset = (long) safePage * safeSize;

        if (offset >= items.size()) {

            return new PersonalizedRecommendationPageDTO(
                    List.of(),
                    safePage,
                    safeSize,
                    false
            );
        }

        int fromIndex = (int) offset;

        int toIndex = Math.min(
                fromIndex + safeSize,
                items.size()
        );

        return new PersonalizedRecommendationPageDTO(

                new ArrayList<>(
                        items.subList(fromIndex, toIndex)
                ),

                safePage,

                safeSize,

                items.size() > toIndex
        );
    }


    // =====================================================
    // MAP HOME RESPONSE -> RECOMMENDATION RESPONSE
    // =====================================================

    private RecommendationResponseDTO toResponse(

            HomeDiscoveryDTO.ServiceItem item,

            String reasonType
    ) {

        RecommendationResponseDTO response =
                new RecommendationResponseDTO();

        response.setServiceId(item.getServiceId());

        response.setServiceName(item.getServiceName());

        response.setDescription(item.getShortDescription());

        response.setCategoryName(item.getAdminCategoryName());

        response.setImageUrl(item.getThumbnail());

        response.setProviderId(item.getProviderId());

        response.setProviderName(item.getProviderName());

        response.setProviderAvatarUrl(item.getProviderAvatar());

        response.setProviderStatus(item.getProviderAccountStatus());

        response.setProviderOpen(item.getCurrentOpen());

        response.setLowestPrice(
                item.getOriginalMinPrice() != null
                        ? item.getOriginalMinPrice()
                        : item.getMinPrice()
        );

        response.setAverageRating(
                item.getRatingAvg() != null
                        ? item.getRatingAvg()
                        : BigDecimal.ZERO
        );

        response.setReviewCount(
                item.getRatingCount() != null
                        ? item.getRatingCount()
                        : 0L
        );

        response.setBookingCount(
                item.getBookingCount() != null
                        ? item.getBookingCount()
                        : 0L
        );

        response.setProvinceCode(item.getProvinceCode());

        response.setCommuneCode(item.getCommuneCode());

        // Không gán điểm tương đồng giả cho gợi ý chung.
        response.setScore(null);

        response.setReasonType(reasonType);

        return response;
    }
}
