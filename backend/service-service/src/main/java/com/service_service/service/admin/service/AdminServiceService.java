package com.service_service.service.admin.service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.service_service.client.ProviderClient;
import com.service_service.dto.ProviderInfoDTO;
import com.service_service.dto.admin.service.AdminServiceResponseDTO;
import com.service_service.dto.admin.service.AdminServiceSearchDTO;
import com.service_service.repository.ServiceRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminServiceService {

    private final ServiceRepository serviceRepository;
    private final ProviderClient providerClient;

    public Page<AdminServiceResponseDTO> search(
            String keyword,
            Long parentCategoryId,
            BigDecimal minRating,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String provinceCode,
            String communeCode,
            Pageable pageable) {

        // =====================================================
        // VALIDATE
        // =====================================================

        validateMinRating(minRating);

        validatePrice(
                minPrice,
                maxPrice);

        // =====================================================
        // KEYWORD
        // =====================================================

        ParsedKeyword parsedKeyword = parseKeyword(keyword);

        // =====================================================
        // LOCATION
        // =====================================================

        String normalizedProvinceCode = normalize(provinceCode);

        String normalizedCommuneCode = normalize(communeCode);

        boolean filterByLocation = normalizedProvinceCode != null
                || normalizedCommuneCode != null;

        /*
         * Khi không lọc location:
         *
         * filterByProvider = false
         *
         * providerIds không được để [] vì JPQL IN ()
         * có thể gây lỗi trên một số DB/Hibernate.
         *
         * Danh sách -1 chỉ là giá trị dummy và sẽ không được sử dụng
         * vì filterByProvider = false.
         */
        boolean filterByProvider = false;

        List<Long> providerIds = List.of(-1L);

        /*
         * Chỉ gọi PROVIDER-SERVICE khi frontend thật sự
         * truyền provinceCode hoặc communeCode.
         */
        if (filterByLocation) {

            providerIds = providerClient.getProviderIdsByLocation(
                    normalizedProvinceCode,
                    normalizedCommuneCode);

            if (providerIds == null) {
                providerIds = List.of();
            }

            providerIds = providerIds
                    .stream()
                    .filter(Objects::nonNull)
                    .distinct()
                    .toList();

            /*
             * Có yêu cầu lọc khu vực nhưng không có Provider
             * nào thuộc khu vực đó.
             *
             * Không cần query service_db nữa.
             */
            if (providerIds.isEmpty()) {
                return Page.empty(pageable);
            }

            filterByProvider = true;
        }

        // =====================================================
        // SEARCH DATABASE
        // =====================================================

        Page<AdminServiceSearchDTO> servicePage = serviceRepository.searchAdminServices(
                parsedKeyword.nameKeyword(),
                parsedKeyword.serviceId(),
                parentCategoryId,
                minRating,
                minPrice,
                maxPrice,
                providerIds,
                filterByProvider,
                pageable);

        // =====================================================
        // PROVIDER INFO FOR CURRENT PAGE
        // =====================================================

        List<Long> pageProviderIds = servicePage
                .getContent()
                .stream()
                .map(AdminServiceSearchDTO::getProviderId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, ProviderInfoDTO> providerMap = getProviderMap(pageProviderIds);

        // =====================================================
        // RESPONSE
        // =====================================================

        return servicePage.map(service -> toResponse(
                service,
                providerMap.get(
                        service.getProviderId())));
    }

    // =========================================================
    // KEYWORD
    // =========================================================

    private ParsedKeyword parseKeyword(
            String keyword) {

        if (keyword == null
                || keyword.isBlank()) {

            return new ParsedKeyword(
                    null,
                    null);
        }

        String value = keyword.trim();

        /*
         * Chỉ khi có # mới tìm theo serviceId.
         *
         * #1000
         * -> serviceId = 1000
         */
        if (value.startsWith("#")) {

            String idPart = value
                    .substring(1)
                    .trim();

            if (idPart.isBlank()
                    || !idPart.matches("\\d+")) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mã dịch vụ không hợp lệ. Vui lòng nhập theo dạng #1000");
            }

            try {

                return new ParsedKeyword(
                        null,
                        Long.valueOf(idPart));

            } catch (NumberFormatException e) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mã dịch vụ không hợp lệ");
            }
        }

        /*
         * Không có #
         *
         * 1000
         * tìm tên chứa "1000"
         *
         * nail
         * tìm tên chứa "nail"
         */
        return new ParsedKeyword(
                value,
                null);
    }

    // =========================================================
    // RATING
    // =========================================================

    private void validateMinRating(
            BigDecimal minRating) {

        if (minRating == null) {
            return;
        }

        if (minRating.compareTo(
                BigDecimal.ZERO) < 0

                || minRating.compareTo(
                        BigDecimal.valueOf(5)) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Số sao phải nằm trong khoảng từ 0 đến 5");
        }
    }

    // =========================================================
    // PRICE
    // =========================================================

    private void validatePrice(
            BigDecimal minPrice,
            BigDecimal maxPrice) {

        if (minPrice != null
                && minPrice.compareTo(
                        BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Giá tối thiểu không được nhỏ hơn 0");
        }

        if (maxPrice != null
                && maxPrice.compareTo(
                        BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Giá tối đa không được nhỏ hơn 0");
        }

        if (minPrice != null
                && maxPrice != null
                && minPrice.compareTo(
                        maxPrice) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Giá tối thiểu không được lớn hơn giá tối đa");
        }
    }

    // =========================================================
    // LOCATION
    // =========================================================

    private String normalize(
            String value) {

        if (value == null
                || value.isBlank()) {

            return null;
        }

        return value.trim();
    }

    // =========================================================
    // PROVIDER
    // =========================================================

    private Map<Long, ProviderInfoDTO> getProviderMap(
            List<Long> providerIds) {

        if (providerIds == null
                || providerIds.isEmpty()) {

            return Map.of();
        }

        Map<Long, ProviderInfoDTO> providerMap = new HashMap<>();

        /*
         * providerIds của page đã distinct,
         * nên mỗi Provider chỉ gọi một lần.
         */
        for (Long providerId : providerIds) {

            ProviderInfoDTO provider = providerClient.getProviderProfile(
                    providerId);

            if (provider != null) {

                providerMap.put(
                        providerId,
                        provider);
            }
        }

        return providerMap;
    }

    // =========================================================
    // RESPONSE
    // =========================================================

    private AdminServiceResponseDTO toResponse(
            AdminServiceSearchDTO service,
            ProviderInfoDTO provider) {

        return AdminServiceResponseDTO
                .builder()

                .serviceId(
                        service.getServiceId())

                .name(
                        service.getName())

                .shortDescription(
                        service.getShortDescription())

                .imageUrl(
                        service.getImageUrl())

                .providerId(
                        service.getProviderId())

                .providerName(
                        provider != null
                                ? provider.getShopName()
                                : null)

                .providerAvatarUrl(
                        provider != null
                                ? provider.getAvatarUrl()
                                : null)

                .categoryId(
                        service.getCategoryId())

                .categoryName(
                        service.getCategoryName())

                .parentCategoryId(
                        service.getParentCategoryId())

                .parentCategoryName(
                        service.getParentCategoryName())

                .minPrice(
                        service.getMinPrice())

                .ratingAvg(
                        service.getRatingAvg() != null
                                ? service.getRatingAvg()
                                : BigDecimal.ZERO)

                .ratingCount(
                        service.getRatingCount() != null
                                ? service.getRatingCount()
                                : 0L)

                .bookingCount(
                        service.getBookingCount() != null
                                ? service.getBookingCount()
                                : 0L)

                .createdAt(
                        service.getCreatedAt())

                .build();
    }

    // =========================================================
    // INTERNAL
    // =========================================================

    private record ParsedKeyword(
            String nameKeyword,
            Long serviceId) {
    }
}
