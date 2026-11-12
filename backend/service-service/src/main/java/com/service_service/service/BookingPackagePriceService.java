
package com.service_service.service;

import com.service_service.dto.BookingPackagePriceDTO;
import com.service_service.dto.ServicePackageResponseDTO;
import com.service_service.entity.ServicePackage;
import com.service_service.repository.ServicePackageRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class BookingPackagePriceService {

    private final ServicePackageRepository packageRepository;
    private final ServicePackageService packageService;

    @Transactional(readOnly = true)
    public BookingPackagePriceDTO get(Long packageId) {

        // =============================================
        // 1. VALIDATE
        // =============================================

        if (packageId == null || packageId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "packageId không hợp lệ."
            );
        }

        // =============================================
        // 2. LẤY GÓI DỊCH VỤ
        // =============================================

        ServicePackage pkg = packageRepository
                .findById(packageId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Không tìm thấy gói dịch vụ."
                        )
                );

        // =============================================
        // 3. KIỂM TRA TRẠNG THÁI HOẠT ĐỘNG
        // =============================================

        if (!Boolean.TRUE.equals(pkg.getIsActive())
                || pkg.getService() == null
                || !Boolean.TRUE.equals(
                        pkg.getService().getIsActive())
                || pkg.getService().getCategory() == null
                || !Boolean.TRUE.equals(
                        pkg.getService()
                                .getCategory()
                                .getIsActive())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Gói hoặc dịch vụ đang ngừng hoạt động."
            );
        }

        // =============================================
        // 4. XÁC ĐỊNH PROVIDER THEO DANH MỤC CHA
        // =============================================
        // Đồng bộ với ServicePackageService.create()
        // và ServiceDetail hiện tại.
        //
        // Không lấy providerId từ pkg.getProviderId()
        // vì một số bản ghi cũ đang không đồng nhất.

        Long providerId = pkg.getService()
                .getCategory()
                .getProvider();

        if (providerId == null || providerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Dịch vụ chưa có nhà cung cấp hợp lệ."
            );
        }

        // =============================================
        // 5. KIỂM TRA GIÁ VÀ THỜI LƯỢNG
        // =============================================

        if (pkg.getBasePrice() == null
                || pkg.getBasePrice().signum() < 0
                || pkg.getDurationMinutes() == null
                || pkg.getDurationMinutes() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Giá hoặc thời lượng gói không hợp lệ."
            );
        }

        // =============================================
        // 6. LẤY GIÁ THEO LOGIC KHUYẾN MÃI CŨ
        // =============================================

        ServicePackageResponseDTO price =
                packageService.getById(packageId);

        if (price.getDiscountedPrice() == null
                || price.getDiscountedPrice().signum() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không tính được giá gói dịch vụ."
            );
        }

        BigDecimal discountAmount =
                price.getDiscountAmount() != null
                        ? price.getDiscountAmount()
                        : BigDecimal.ZERO;

        // =============================================
        // 7. TRẢ GIÁ GÓI CHO BOOKING-SERVICE
        // =============================================

        return new BookingPackagePriceDTO(
                pkg.getPackageId(),
                pkg.getService().getServiceId(),
                providerId,
                pkg.getService().getName(),
                pkg.getName(),

                price.getBasePrice(),
                Boolean.TRUE.equals(price.getHasDiscount()),
                price.getDiscountScope(),
                price.getDiscountType(),
                price.getDiscountValue(),
                discountAmount,
                price.getDiscountedPrice(),
                pkg.getDurationMinutes()
        );
    }
}
