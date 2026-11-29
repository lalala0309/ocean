
package com.booking_service.service;

import com.booking_service.client.AreaClient;
import com.booking_service.client.ProviderClient;

import com.booking_service.dto.CoordinateAreaResponseDTO;
import com.booking_service.dto.ProviderServiceAreaCheckDTO;
import com.booking_service.dto.ServiceAreaEligibilityResponseDTO;

import feign.FeignException;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class BookingServiceAreaValidator {

    private final AreaClient areaClient;
    private final ProviderClient providerClient;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    /**
     * Kiểm tra khu vực phục vụ tại tọa độ khách chọn.
     *
     * Chỉ kiểm tra khu vực:
     * - Không kiểm tra lịch bận.
     * - Không tự động xác nhận booking.
     * - Không tạo booking hoặc payment.
     */
    public ServiceAreaEligibilityResponseDTO check(
            Long providerId,
            Double latitude,
            Double longitude
    ) {

        // =========================================
        // 1. VALIDATE THAM SỐ
        // =========================================

        if (providerId == null || providerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider ID không hợp lệ"
            );
        }

        if (latitude == null
                || longitude == null
                || !Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || latitude < -90
                || latitude > 90
                || longitude < -180
                || longitude > 180) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tọa độ không hợp lệ"
            );
        }

        // =========================================
        // 2. GỌI AREA-SERVICE
        // TỌA ĐỘ -> MÃ TỈNH/XÃ
        // =========================================

        CoordinateAreaResponseDTO area;

        try {

            area = areaClient.resolveCoordinates(
                    latitude,
                    longitude
            );

        } catch (FeignException exception) {

            if (exception.status() == 422) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        "Không xác định được xã/phường tại địa điểm đã chọn",
                        exception
                );
            }

            // Lỗi kết nối, timeout, 500, 503...
            // Không mặc nhiên cho phép tạo booking.
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể kiểm tra khu vực. Vui lòng thử lại.",
                    exception
            );
        }

        if (area == null
                || area.provinceCode() == null
                || area.provinceCode().isBlank()
                || area.communeCode() == null
                || area.communeCode().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AREA-SERVICE trả về dữ liệu không hợp lệ"
            );
        }

        // =========================================
        // 3. GỌI PROVIDER-SERVICE
        // KIỂM TRA KHU VỰC ĐÃ ĐĂNG KÝ
        // =========================================

        ProviderServiceAreaCheckDTO result;

        try {

            result = providerClient.checkServiceArea(
                    internalServiceKey,
                    providerId,
                    area.provinceCode(),
                    area.communeCode()
            );

        } catch (FeignException exception) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể xác minh khu vực phục vụ của nhà cung cấp",
                    exception
            );
        }

        // =========================================
        // 4. KIỂM TRA RESPONSE
        // =========================================

        if (result == null
                || result.providerId() == null
                || !providerId.equals(result.providerId())
                || !area.provinceCode().equals(
                        result.provinceCode()
                )
                || !area.communeCode().equals(
                        result.communeCode()
                )
                || result.serviceable() == null) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Dữ liệu kiểm tra khu vực không đồng bộ"
            );
        }

        boolean serviceable =
                Boolean.TRUE.equals(result.serviceable());

        String message = serviceable
                ? "Nhà cung cấp có hỗ trợ khu vực này"
                : "Nhà cung cấp không hỗ trợ địa điểm đã chọn";

        return new ServiceAreaEligibilityResponseDTO(
                providerId,
                area.provinceCode(),
                area.provinceName(),
                area.communeCode(),
                area.communeName(),
                serviceable,
                message
        );
    }

    /**
     * Bắt buộc kiểm tra khu vực trước khi tạo Booking.
     *
     * Áp dụng cho cả INSTANT và SCHEDULED.
     */
    public void requireServiceable(
            Long providerId,
            Double latitude,
            Double longitude
    ) {

        ServiceAreaEligibilityResponseDTO result =
                check(providerId, latitude, longitude);

        if (!result.serviceable()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Nhà cung cấp không hỗ trợ địa điểm sử dụng dịch vụ này"
            );
        }
    }
}
