package com.service_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import com.service_service.dto.ServiceMinPriceDTO;
import com.service_service.dto.ServicePackageDiscountResponseDTO;
import com.service_service.dto.ServicePackageRequestDTO;
import com.service_service.dto.ServicePackageResponseDTO;
import com.service_service.entity.Service;
import com.service_service.entity.ServicePackage;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.repository.ServiceRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class ServicePackageService {

    private final ServicePackageRepository packageRepository;
    private final ServiceRepository serviceRepository;
    private final ServicePackageDiscountService discountService;

    public List<ServicePackageResponseDTO> getByServiceId(Long serviceId) {
        return packageRepository.findByService_ServiceIdOrderByCreatedAtAsc(serviceId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    public ServicePackageResponseDTO getById(Long packageId) {
        return toDTO(findOrThrow(packageId));
    }

    @Transactional
    public ServicePackageResponseDTO create(ServicePackageRequestDTO req) {
        Service service = serviceRepository.findById(req.getServiceId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy dịch vụ"));

        ServicePackage pkg = ServicePackage.builder()
                .service(service)
                .providerId(service.getCategory() != null
                        ? service.getCategory().getProvider()
                        : null)
                .name(req.getName())
                .description(req.getDescription())
                .basePrice(req.getBasePrice())
                .durationMinutes(req.getDurationMinutes())
                .unit(req.getUnit())
                .isActive(req.getIsActive() != null ? req.getIsActive() : true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        return toDTO(packageRepository.save(pkg));
    }

    @Transactional
    public ServicePackageResponseDTO update(Long packageId, ServicePackageRequestDTO req) {
        ServicePackage pkg = findOrThrow(packageId);

        if (req.getName() != null)
            pkg.setName(req.getName());
        if (req.getDescription() != null)
            pkg.setDescription(req.getDescription());
        if (req.getBasePrice() != null)
            pkg.setBasePrice(req.getBasePrice());
        if (req.getDurationMinutes() != null)
            pkg.setDurationMinutes(req.getDurationMinutes());
        if (req.getUnit() != null)
            pkg.setUnit(req.getUnit());
        if (req.getIsActive() != null)
            pkg.setIsActive(req.getIsActive());
        pkg.setUpdatedAt(LocalDateTime.now());

        return toDTO(packageRepository.save(pkg));
    }

    @Transactional
    public void delete(Long packageId) {
        if (!packageRepository.existsById(packageId))
            throw new RuntimeException("Không tìm thấy gói dịch vụ");
        packageRepository.deleteById(packageId);
    }

    private ServicePackage findOrThrow(Long id) {
        return packageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy gói dịch vụ"));
    }

    private ServicePackageResponseDTO toDTO(
            ServicePackage p) {

        BigDecimal originalPrice = p.getBasePrice() != null
                ? p.getBasePrice()
                : BigDecimal.ZERO;

        ServicePackageDiscountResponseDTO activeDiscount = discountService
                .getActiveByPackageId(
                        p.getPackageId())
                .orElse(null);

        boolean hasDiscount = activeDiscount != null
                && Boolean.TRUE.equals(
                        activeDiscount
                                .getCurrentlyEffective())
                && activeDiscount
                        .getFinalPrice() != null
                && activeDiscount
                        .getFinalPrice()
                        .compareTo(originalPrice) < 0;

        BigDecimal discountAmount = hasDiscount
                && activeDiscount.getDiscountAmount() != null
                        ? activeDiscount.getDiscountAmount()
                        : BigDecimal.ZERO;

        BigDecimal discountedPrice = hasDiscount
                && activeDiscount.getFinalPrice() != null
                        ? activeDiscount.getFinalPrice()
                        : originalPrice;

        return ServicePackageResponseDTO.builder()
                .packageId(p.getPackageId())

                .serviceId(
                        p.getService() != null
                                ? p.getService().getServiceId()
                                : null)

                .serviceName(
                        p.getService() != null
                                ? p.getService().getName()
                                : null)

                .name(p.getName())
                .description(p.getDescription())

                .basePrice(originalPrice)

                // ===== GIÁ SAU GIẢM =====

                .hasDiscount(hasDiscount)

                .discountScope(
                        hasDiscount
                                && activeDiscount.getScope() != null
                                        ? activeDiscount
                                                .getScope()
                                                .name()
                                        : null)

                .discountType(
                        hasDiscount
                                && activeDiscount
                                        .getDiscountType() != null
                                                ? activeDiscount
                                                        .getDiscountType()
                                                        .name()
                                                : null)

                .discountValue(
                        hasDiscount
                                ? activeDiscount.getValue()
                                : null)

                .originalPrice(originalPrice)

                .discountAmount(discountAmount)

                .discountedPrice(discountedPrice)
                .discountStartAt(
                        hasDiscount
                                ? activeDiscount.getStartAt()
                                : null)

                .discountEndAt(
                        hasDiscount
                                ? activeDiscount.getEndAt()
                                : null)

                .durationMinutes(
                        p.getDurationMinutes())

                .unit(p.getUnit())

                .bookingCount(
                        p.getBookingCount() != null
                                ? p.getBookingCount()
                                : 0L)

                .ratingCount(
                        p.getRatingCount() != null
                                ? p.getRatingCount()
                                : 0L)

                .ratingSum(
                        p.getRatingSum() != null
                                ? p.getRatingSum()
                                : 0L)

                .ratingAvg(
                        p.getRatingAvg() != null
                                ? p.getRatingAvg()
                                : BigDecimal.ZERO)

                .rating1Count(
                        p.getRating1Count() != null
                                ? p.getRating1Count()
                                : 0L)

                .rating2Count(
                        p.getRating2Count() != null
                                ? p.getRating2Count()
                                : 0L)

                .rating3Count(
                        p.getRating3Count() != null
                                ? p.getRating3Count()
                                : 0L)

                .rating4Count(
                        p.getRating4Count() != null
                                ? p.getRating4Count()
                                : 0L)

                .rating5Count(
                        p.getRating5Count() != null
                                ? p.getRating5Count()
                                : 0L)

                .isActive(p.getIsActive())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    public List<ServiceMinPriceDTO> getMinPriceByServiceIds(List<Long> serviceIds) {
        if (serviceIds == null || serviceIds.isEmpty()) {
            return List.of();
        }

        return packageRepository.findMinPriceByServiceIds(serviceIds);
    }
}
