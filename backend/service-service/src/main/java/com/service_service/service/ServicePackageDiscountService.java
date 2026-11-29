package com.service_service.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.service_service.dto.ServiceDiscountSummaryDTO;
import com.service_service.dto.ServicePackageDiscountRequestDTO;
import com.service_service.dto.ServicePackageDiscountResponseDTO;
import com.service_service.entity.ServicePackage;
import com.service_service.entity.ServicePackageDiscount;
import com.service_service.enums.DiscountScope;
import com.service_service.enums.DiscountType;
import com.service_service.repository.ServicePackageDiscountRepository;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.repository.ServiceRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServicePackageDiscountService {

    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    private final ServicePackageDiscountRepository discountRepository;

    private final ServicePackageRepository packageRepository;

    private final ServiceRepository serviceRepository;

    /**
     * Lấy toàn bộ lịch sử giảm giá liên quan tới package.
     *
     * Bao gồm:
     * - giảm riêng của package;
     * - giảm toàn service chứa package.
     */
    @Transactional
    public List<ServicePackageDiscountResponseDTO> getByPackageId(
            Long packageId) {
        ServicePackage targetPackage = getPackageOrThrow(packageId);

        if (targetPackage.getService() == null) {
            throw new IllegalStateException(
                    "Gói dịch vụ chưa được liên kết với dịch vụ");
        }

        Long serviceId = targetPackage.getService().getServiceId();

        return discountRepository.findRelevantDiscounts(
                packageId,
                serviceId,
                DiscountScope.PACKAGE,
                DiscountScope.SERVICE)
                .stream()
                .map(discount -> toDTO(discount, targetPackage))
                .toList();
    }

    /**
     * Lấy giảm giá đang được áp dụng cho package.
     *
     * Quy tắc:
     * 1. Ưu tiên giảm giá riêng PACKAGE.
     * 2. Nếu không có thì dùng giảm giá SERVICE.
     * 3. Nếu có nhiều giảm giá cùng loại, dùng bản ghi mới nhất.
     */
    @Transactional
    public Optional<ServicePackageDiscountResponseDTO> getActiveByPackageId(
            Long packageId) {
        ServicePackage targetPackage = getPackageOrThrow(packageId);

        if (targetPackage.getService() == null) {
            throw new IllegalStateException(
                    "Gói dịch vụ chưa được liên kết với dịch vụ");
        }

        LocalDateTime now = LocalDateTime.now();

        List<ServicePackageDiscount> packageDiscounts = discountRepository.findActivePackageDiscounts(
                packageId,
                now,
                DiscountScope.PACKAGE);

        if (!packageDiscounts.isEmpty()) {
            return Optional.of(
                    toDTO(packageDiscounts.get(0), targetPackage));
        }

        Long serviceId = targetPackage.getService().getServiceId();

        List<ServicePackageDiscount> serviceDiscounts = discountRepository.findActiveServiceDiscounts(
                serviceId,
                now,
                DiscountScope.SERVICE);

        if (!serviceDiscounts.isEmpty()) {
            return Optional.of(
                    toDTO(serviceDiscounts.get(0), targetPackage));
        }

        return Optional.empty();
    }

    private record PackagePriceResult(
            ServicePackage servicePackage,
            ServicePackageDiscount discount,
            BigDecimal originalPrice,
            BigDecimal finalPrice) {
    }

    @Transactional
    public ServiceDiscountSummaryDTO getServiceDiscountSummary(
            Long serviceId) {

        getServiceOrThrow(serviceId);

        LocalDateTime now = LocalDateTime.now();

        List<ServicePackage> activePackages = packageRepository
                .findByService_ServiceIdOrderByCreatedAtAsc(serviceId)
                .stream()
                .filter(servicePackage -> Boolean.TRUE.equals(servicePackage.getIsActive()))
                .filter(servicePackage -> servicePackage.getBasePrice() != null
                        && servicePackage.getBasePrice()
                                .compareTo(BigDecimal.ZERO) >= 0)
                .toList();

        if (activePackages.isEmpty()) {
            return ServiceDiscountSummaryDTO.builder()
                    .serviceId(serviceId)
                    .hasDiscount(false)
                    .originalMinPrice(null)
                    .discountedMinPrice(null)
                    .build();
        }

        List<PackagePriceResult> results = activePackages
                .stream()
                .map(servicePackage -> calculatePackagePriceResult(
                        servicePackage,
                        now))
                .toList();

        /*
         * Giá gốc thấp nhất của tất cả package.
         */
        BigDecimal minimumOriginalPrice = results
                .stream()
                .map(PackagePriceResult::originalPrice)
                .min(BigDecimal::compareTo)
                .orElse(null);

        /*
         * Các package thực sự đang giảm giá.
         */
        List<PackagePriceResult> discountedResults = results
                .stream()
                .filter(result -> result.discount() != null)
                .filter(result -> result.finalPrice()
                        .compareTo(
                                result.originalPrice()) < 0)
                .toList();

        /*
         * Không có giảm giá:
         * vẫn trả giá gốc để frontend hiển thị.
         */
        if (discountedResults.isEmpty()) {
            return ServiceDiscountSummaryDTO.builder()
                    .serviceId(serviceId)
                    .hasDiscount(false)
                    .discountScope(null)
                    .discountType(null)
                    .discountValue(null)
                    .originalMinPrice(minimumOriginalPrice)
                    .discountedMinPrice(minimumOriginalPrice)
                    .build();
        }

        /*
         * Trong các package đang giảm,
         * lấy package có giá sau giảm thấp nhất.
         */
        PackagePriceResult cheapestDiscountedPackage = discountedResults.stream()
                .min(Comparator.comparing(
                        PackagePriceResult::finalPrice))
                .orElseThrow();

        ServicePackageDiscount appliedDiscount = cheapestDiscountedPackage.discount();


        return ServiceDiscountSummaryDTO.builder()
                .serviceId(serviceId)
                .hasDiscount(true)

                .discountScope(
                        appliedDiscount.getScope())

                .discountType(
                        appliedDiscount.getDiscountType())

                .discountValue(
                        appliedDiscount.getValue())

                .originalMinPrice(
                        cheapestDiscountedPackage.originalPrice())

                .discountedMinPrice(
                        cheapestDiscountedPackage.finalPrice())

                // Thời gian của đúng ưu đãi được chọn
                .discountEndAt(
                        appliedDiscount.getEndAt())

                .build();

    }

    private PackagePriceResult calculatePackagePriceResult(
            ServicePackage servicePackage,
            LocalDateTime now) {
        BigDecimal originalPrice = servicePackage.getBasePrice() != null
                ? servicePackage.getBasePrice()
                : BigDecimal.ZERO;

        ServicePackageDiscount appliedDiscount = findApplicableDiscount(
                servicePackage,
                now);

        if (appliedDiscount == null) {
            return new PackagePriceResult(
                    servicePackage,
                    null,
                    originalPrice.setScale(
                            2,
                            RoundingMode.HALF_UP),
                    originalPrice.setScale(
                            2,
                            RoundingMode.HALF_UP));
        }

        BigDecimal discountAmount = calculateDiscountAmount(
                originalPrice,
                appliedDiscount);

        BigDecimal finalPrice = originalPrice.subtract(
                discountAmount);

        if (finalPrice.compareTo(
                BigDecimal.ZERO) < 0) {
            finalPrice = BigDecimal.ZERO;
        }

        return new PackagePriceResult(
                servicePackage,
                appliedDiscount,
                originalPrice.setScale(
                        2,
                        RoundingMode.HALF_UP),
                finalPrice.setScale(
                        2,
                        RoundingMode.HALF_UP));
    }

    private ServicePackageDiscount findApplicableDiscount(
            ServicePackage servicePackage,
            LocalDateTime now) {
        /*
         * Ưu tiên giảm riêng cho package.
         */
        List<ServicePackageDiscount> packageDiscounts = discountRepository
                .findActivePackageDiscounts(
                        servicePackage.getPackageId(),
                        now,
                        DiscountScope.PACKAGE);

        if (!packageDiscounts.isEmpty()) {
            return packageDiscounts.get(0);
        }

        if (servicePackage.getService() == null) {
            return null;
        }

        /*
         * Nếu package không có giảm riêng,
         * dùng giảm toàn service.
         */
        List<ServicePackageDiscount> serviceDiscounts = discountRepository
                .findActiveServiceDiscounts(
                        servicePackage
                                .getService()
                                .getServiceId(),
                        now,
                        DiscountScope.SERVICE);

        if (!serviceDiscounts.isEmpty()) {
            return serviceDiscounts.get(0);
        }

        return null;
    }

    /**
     * Lấy danh sách giảm giá được tạo cho một service.
     */
    @Transactional
    public List<ServicePackageDiscountResponseDTO> getByServiceId(
            Long serviceId) {
        getServiceOrThrow(serviceId);

        return discountRepository
                .findByService_ServiceIdOrderByCreatedAtDesc(serviceId)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Transactional
    public ServicePackageDiscountResponseDTO create(
            ServicePackageDiscountRequestDTO req) {
        validateRequest(req);

        ServicePackageDiscount discount = ServicePackageDiscount.builder()
                .scope(req.getScope())
                .discountType(req.getDiscountType())
                .value(req.getValue())
                .startAt(req.getStartAt())
                .endAt(req.getEndAt())
                .isActive(
                        req.getIsActive() != null
                                ? req.getIsActive()
                                : true)
                .createdAt(LocalDateTime.now())
                .build();

        assignDiscountTarget(
                discount,
                req.getScope(),
                req.getPackageId(),
                req.getServiceId());

        ServicePackageDiscount saved = discountRepository.save(discount);

        return toDTO(saved);
    }

    @Transactional
    public ServicePackageDiscountResponseDTO update(
            Long packageDiscountId,
            ServicePackageDiscountRequestDTO req) {
        ServicePackageDiscount discount = discountRepository.findById(packageDiscountId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy giảm giá có ID: "
                                + packageDiscountId));

        /*
         * Vì đây là PUT nên request phải chứa đầy đủ dữ liệu.
         */
        validateRequest(req);

        discount.setScope(req.getScope());
        discount.setDiscountType(req.getDiscountType());
        discount.setValue(req.getValue());
        discount.setStartAt(req.getStartAt());
        discount.setEndAt(req.getEndAt());

        if (req.getIsActive() != null) {
            discount.setIsActive(req.getIsActive());
        }

        /*
         * Gán lại đối tượng áp dụng và làm sạch quan hệ cũ.
         */
        assignDiscountTarget(
                discount,
                req.getScope(),
                req.getPackageId(),
                req.getServiceId());

        ServicePackageDiscount saved = discountRepository.save(discount);

        return toDTO(saved);
    }

    @Transactional
    public ServicePackageDiscountResponseDTO updateStatus(
            Long packageDiscountId,
            Boolean active) {
        if (active == null) {
            throw new IllegalArgumentException(
                    "Trạng thái giảm giá không được để trống");
        }

        ServicePackageDiscount discount = discountRepository.findById(packageDiscountId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy giảm giá có ID: "
                                + packageDiscountId));

        discount.setIsActive(active);

        return toDTO(discountRepository.save(discount));
    }

    @Transactional
    public void delete(Long packageDiscountId) {
        ServicePackageDiscount discount = discountRepository.findById(packageDiscountId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy giảm giá có ID: "
                                + packageDiscountId));

        discountRepository.delete(discount);
    }

    /**
     * Gán package/service theo scope.
     */
    private void assignDiscountTarget(
            ServicePackageDiscount discount,
            DiscountScope scope,
            Long packageId,
            Long serviceId) {
        if (scope == DiscountScope.PACKAGE) {
            ServicePackage servicePackage = getPackageOrThrow(packageId);

            if (servicePackage.getService() == null) {
                throw new IllegalStateException(
                        "Gói dịch vụ chưa được liên kết với dịch vụ");
            }

            discount.setServicePackage(servicePackage);
            discount.setService(servicePackage.getService());

            return;
        }

        if (scope == DiscountScope.SERVICE) {
            com.service_service.entity.Service service = getServiceOrThrow(serviceId);

            /*
             * Giảm toàn service thì package phải null.
             */
            discount.setServicePackage(null);
            discount.setService(service);

            return;
        }

        throw new IllegalArgumentException(
                "Phạm vi giảm giá không hợp lệ");
    }

    private void validateRequest(
            ServicePackageDiscountRequestDTO req) {
        if (req == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu giảm giá không được để trống");
        }

        if (req.getScope() == null) {
            throw new IllegalArgumentException(
                    "Phạm vi giảm giá không được để trống");
        }

        if (req.getDiscountType() == null) {
            throw new IllegalArgumentException(
                    "Loại giảm giá không được để trống");
        }

        validateTarget(req);

        validateValue(
                req.getDiscountType(),
                req.getValue());

        validateTime(
                req.getStartAt(),
                req.getEndAt());
    }

    private void validateTarget(
            ServicePackageDiscountRequestDTO req) {
        if (req.getScope() == DiscountScope.PACKAGE) {
            if (req.getPackageId() == null) {
                throw new IllegalArgumentException(
                        "packageId là bắt buộc khi scope là PACKAGE");
            }

            return;
        }

        if (req.getScope() == DiscountScope.SERVICE) {
            if (req.getServiceId() == null) {
                throw new IllegalArgumentException(
                        "serviceId là bắt buộc khi scope là SERVICE");
            }

            return;
        }

        throw new IllegalArgumentException(
                "Scope chỉ được là PACKAGE hoặc SERVICE");
    }

    private void validateValue(
            DiscountType discountType,
            BigDecimal value) {
        if (value == null) {
            throw new IllegalArgumentException(
                    "Giá trị giảm không được để trống");
        }

        if (value.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Giá trị giảm phải lớn hơn 0");
        }

        if (discountType == DiscountType.PERCENT
                && value.compareTo(ONE_HUNDRED) > 0) {
            throw new IllegalArgumentException(
                    "Phần trăm giảm không được vượt quá 100");
        }
    }

    private void validateTime(
            LocalDateTime startAt,
            LocalDateTime endAt) {
        if (startAt == null) {
            throw new IllegalArgumentException(
                    "Thời gian bắt đầu không được để trống");
        }

        if (endAt == null) {
            throw new IllegalArgumentException(
                    "Thời gian kết thúc không được để trống");
        }

        if (!endAt.isAfter(startAt)) {
            throw new IllegalArgumentException(
                    "Thời gian kết thúc phải sau thời gian bắt đầu");
        }
    }

    private ServicePackage getPackageOrThrow(Long packageId) {
        if (packageId == null) {
            throw new IllegalArgumentException(
                    "packageId không được để trống");
        }

        return packageRepository.findById(packageId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy gói dịch vụ có ID: "
                                + packageId));
    }

    private com.service_service.entity.Service getServiceOrThrow(
            Long serviceId) {
        if (serviceId == null) {
            throw new IllegalArgumentException(
                    "serviceId không được để trống");
        }

        return serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy dịch vụ có ID: "
                                + serviceId));
    }

    private boolean isCurrentlyEffective(
            ServicePackageDiscount discount) {
        if (!Boolean.TRUE.equals(discount.getIsActive())) {
            return false;
        }

        LocalDateTime now = LocalDateTime.now();

        if (discount.getStartAt() != null
                && now.isBefore(discount.getStartAt())) {
            return false;
        }

        if (discount.getEndAt() != null
                && now.isAfter(discount.getEndAt())) {
            return false;
        }

        return true;
    }

    private BigDecimal calculateDiscountAmount(
            BigDecimal originalPrice,
            ServicePackageDiscount discount) {
        if (originalPrice == null
                || originalPrice.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal discountAmount;

        if (discount.getDiscountType() == DiscountType.PERCENT) {
            discountAmount = originalPrice
                    .multiply(discount.getValue())
                    .divide(
                            ONE_HUNDRED,
                            2,
                            RoundingMode.HALF_UP);
        } else {
            discountAmount = discount.getValue();
        }

        /*
         * Không cho số tiền giảm lớn hơn giá gốc.
         */
        if (discountAmount.compareTo(originalPrice) > 0) {
            discountAmount = originalPrice;
        }

        return discountAmount.setScale(
                2,
                RoundingMode.HALF_UP);
    }

    private ServicePackageDiscountResponseDTO toDTO(
            ServicePackageDiscount discount) {
        return ServicePackageDiscountResponseDTO.builder()
                .packageDiscountId(
                        discount.getPackageDiscountId())
                .packageId(
                        discount.getServicePackage() != null
                                ? discount.getServicePackage().getPackageId()
                                : null)
                .serviceId(
                        discount.getService() != null
                                ? discount.getService().getServiceId()
                                : null)
                .scope(discount.getScope())
                .discountType(discount.getDiscountType())
                .value(discount.getValue())
                .startAt(discount.getStartAt())
                .endAt(discount.getEndAt())
                .isActive(discount.getIsActive())
                .createdAt(discount.getCreatedAt())
                .currentlyEffective(
                        isCurrentlyEffective(discount))
                .build();
    }

    private ServicePackageDiscountResponseDTO toDTO(
            ServicePackageDiscount discount,
            ServicePackage targetPackage) {
        BigDecimal originalPrice = targetPackage.getBasePrice() != null
                ? targetPackage.getBasePrice()
                : BigDecimal.ZERO;

        boolean effective = isCurrentlyEffective(discount);

        BigDecimal discountAmount = effective
                ? calculateDiscountAmount(
                        originalPrice,
                        discount)
                : BigDecimal.ZERO;

        BigDecimal finalPrice = originalPrice.subtract(discountAmount);

        if (finalPrice.compareTo(BigDecimal.ZERO) < 0) {
            finalPrice = BigDecimal.ZERO;
        }

        return ServicePackageDiscountResponseDTO.builder()
                .packageDiscountId(
                        discount.getPackageDiscountId())
                .packageId(
                        discount.getServicePackage() != null
                                ? discount.getServicePackage().getPackageId()
                                : null)
                .serviceId(
                        discount.getService() != null
                                ? discount.getService().getServiceId()
                                : null)
                .scope(discount.getScope())
                .discountType(discount.getDiscountType())
                .value(discount.getValue())
                .startAt(discount.getStartAt())
                .endAt(discount.getEndAt())
                .isActive(discount.getIsActive())
                .createdAt(discount.getCreatedAt())
                .originalPrice(
                        originalPrice.setScale(
                                2,
                                RoundingMode.HALF_UP))
                .discountAmount(discountAmount)
                .finalPrice(
                        finalPrice.setScale(
                                2,
                                RoundingMode.HALF_UP))
                .currentlyEffective(effective)
                .build();
    }
}
