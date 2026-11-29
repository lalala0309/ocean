package com.provider_service.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.provider_service.dto.internal.InternalBookingCompletedRequestDTO;
import com.provider_service.dto.internal.InternalReviewCreatedRequestDTO;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.entity.EmployeeCommission;
import com.provider_service.repository.EmployeeCommissionRepository;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.entity.ProviderStatisticEvent;
import com.provider_service.enums.ProviderStatisticEventType;
import com.provider_service.repository.ProviderStatisticEventRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderStatisticInternalService {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final ProviderStatisticEventRepository statisticEventRepository;
    private final EmployeeCommissionRepository employeeCommissionRepository;
    /**
     * Booking hoàn thành:
     * - tăng lượt đặt của nhà cung cấp
     * - tăng lượt đặt của nhân viên thực hiện nếu có
     */
    @Transactional
    public void recordBookingCompleted(
            InternalBookingCompletedRequestDTO request) {

        validateBookingCompletedRequest(request);

        // Chống cộng trùng khi booking-service retry
        boolean alreadyProcessed = statisticEventRepository
                .existsByEventTypeAndReferenceId(
                        ProviderStatisticEventType.BOOKING_COMPLETED,
                        request.getBookingId());

        if (alreadyProcessed) {
            return;
        }

        ProviderProfile provider = providerProfileRepository
                .findByIdForUpdate(request.getProviderId())
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy nhà cung cấp: "
                                + request.getProviderId()));

        provider.setBookingCount(
                safeLong(provider.getBookingCount()) + 1L);

        providerProfileRepository.save(provider);

        if (request.getEmployeeId() != null) {
            ProviderEmployee employee = providerEmployeeRepository
                    .findByIdForUpdate(request.getEmployeeId())
                    .orElseThrow(() -> new RuntimeException(
                            "Không tìm thấy nhân viên: "
                                    + request.getEmployeeId()));

            validateEmployeeBelongsToProvider(
                    employee,
                    provider.getProfileId());

            employee.setBookingCount(
                    safeLong(employee.getBookingCount()) + 1L);

            providerEmployeeRepository.save(employee);
            recordEmployeeCommission(request, employee);
        }

        statisticEventRepository.save(
                ProviderStatisticEvent.builder()
                        .eventType(ProviderStatisticEventType.BOOKING_COMPLETED)
                        .referenceId(request.getBookingId())
                        .providerId(request.getProviderId())
                        .employeeId(request.getEmployeeId())
                        .createdAt(LocalDateTime.now())
                        .build());
    }

    /**
     * Review hợp lệ:
     * - tăng lượt đánh giá
     * - cộng tổng sao
     * - tính lại điểm trung bình
     * cho provider và nhân viên thực hiện
     */
    @Transactional
    public void recordReviewCreated(
            InternalReviewCreatedRequestDTO request) {

        validateReviewRequest(request);

        // Chống cộng trùng khi review-service gửi lại
        boolean alreadyProcessed = statisticEventRepository
                .existsByEventTypeAndReferenceId(
                        ProviderStatisticEventType.REVIEW_CREATED,
                        request.getReviewId());

        if (alreadyProcessed) {
            return;
        }

        ProviderProfile provider = providerProfileRepository
                .findByIdForUpdate(request.getProviderId())
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy nhà cung cấp: "
                                + request.getProviderId()));

        updateProviderRating(provider, request.getRating());
        providerProfileRepository.save(provider);

        if (request.getEmployeeId() != null) {
            ProviderEmployee employee = providerEmployeeRepository
                    .findByIdForUpdate(request.getEmployeeId())
                    .orElseThrow(() -> new RuntimeException(
                            "Không tìm thấy nhân viên: "
                                    + request.getEmployeeId()));

            validateEmployeeBelongsToProvider(
                    employee,
                    provider.getProfileId());

            updateEmployeeRating(employee, request.getRating());
            providerEmployeeRepository.save(employee);
        }

        statisticEventRepository.save(
                ProviderStatisticEvent.builder()
                        .eventType(ProviderStatisticEventType.REVIEW_CREATED)
                        .referenceId(request.getReviewId())
                        .providerId(request.getProviderId())
                        .employeeId(request.getEmployeeId())
                        .createdAt(LocalDateTime.now())
                        .build());
    }

    /**
     * Ghi khoản hoa hồng cho nhân viên thực hiện đơn.
     * Bỏ qua nếu booking-service không gửi giá trị đơn.
     */
    private void recordEmployeeCommission(
            InternalBookingCompletedRequestDTO request,
            ProviderEmployee employee) {

        BigDecimal base = request.getCommissionBase();

        if (base == null || base.signum() <= 0) {
            return;
        }

        if (employeeCommissionRepository
                .existsByBookingId(request.getBookingId())) {
            return;
        }

        BigDecimal rate = employee.getCommissionRate() != null
                ? employee.getCommissionRate()
                : BigDecimal.ZERO;

        BigDecimal amount = base
                .multiply(rate)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        employeeCommissionRepository.save(
                EmployeeCommission.builder()
                        .bookingId(request.getBookingId())
                        .providerId(request.getProviderId())
                        .employeeId(employee.getEmployeeId())
                        .baseAmount(base)
                        .commissionRate(rate)
                        .commissionAmount(amount)
                        .completedAt(LocalDateTime.now())
                        .build());
    }

    private void updateProviderRating(
            ProviderProfile provider,
            Integer rating) {

        long newRatingSum = safeLong(provider.getRatingSum()) + rating;

        int newRatingCount = safeInteger(provider.getRatingCount()) + 1;

        BigDecimal newRatingAvg = calculateAverage(
                newRatingSum,
                newRatingCount);

        provider.setRatingSum(newRatingSum);
        provider.setRatingCount(newRatingCount);
        provider.setRatingAvg(newRatingAvg);
    }

    private void updateEmployeeRating(
            ProviderEmployee employee,
            Integer rating) {

        long newRatingSum = safeLong(employee.getRatingSum()) + rating;

        int newRatingCount = safeInteger(employee.getRatingCount()) + 1;

        BigDecimal newRatingAvg = calculateAverage(
                newRatingSum,
                newRatingCount);

        employee.setRatingSum(newRatingSum);
        employee.setRatingCount(newRatingCount);
        employee.setRatingAvg(newRatingAvg);
    }

    private BigDecimal calculateAverage(
            long ratingSum,
            int ratingCount) {

        if (ratingCount <= 0) {
            return BigDecimal.ZERO;
        }

        return BigDecimal.valueOf(ratingSum)
                .divide(
                        BigDecimal.valueOf(ratingCount),
                        2,
                        RoundingMode.HALF_UP);
    }

    private void validateBookingCompletedRequest(
            InternalBookingCompletedRequestDTO request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu booking không được để trống");
        }

        if (request.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "bookingId không được để trống");
        }

        if (request.getProviderId() == null) {
            throw new IllegalArgumentException(
                    "providerId không được để trống");
        }
    }

    private void validateReviewRequest(
            InternalReviewCreatedRequestDTO request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu đánh giá không được để trống");
        }

        if (request.getReviewId() == null) {
            throw new IllegalArgumentException(
                    "reviewId không được để trống");
        }

        if (request.getProviderId() == null) {
            throw new IllegalArgumentException(
                    "providerId không được để trống");
        }

        if (request.getRating() == null
                || request.getRating() < 1
                || request.getRating() > 5) {

            throw new IllegalArgumentException(
                    "rating phải nằm trong khoảng từ 1 đến 5");
        }
    }

    private void validateEmployeeBelongsToProvider(
            ProviderEmployee employee,
            Long providerId) {

        if (employee.getProvider() == null
                || employee.getProvider().getProfileId() == null
                || !employee.getProvider()
                        .getProfileId()
                        .equals(providerId)) {

            throw new IllegalArgumentException(
                    "Nhân viên không thuộc nhà cung cấp này");
        }
    }

    private long safeLong(Long value) {
        return value == null ? 0L : value;
    }

    private int safeInteger(Integer value) {
        return value == null ? 0 : value;
    }
}
