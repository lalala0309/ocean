package com.service_service.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.service_service.dto.statistics.BookingCompletedStatisticsRequest;
import com.service_service.dto.statistics.ReviewCreatedStatisticsRequest;
import com.service_service.entity.ServicePackage;
import com.service_service.entity.StatisticEvent;
import com.service_service.enums.StatisticEventType;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.repository.ServiceRepository;
import com.service_service.repository.StatisticEventRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServiceStatisticsService {

    private final ServiceRepository serviceRepository;
    private final ServicePackageRepository packageRepository;
    private final StatisticEventRepository statisticEventRepository;

    /**
     * Được gọi khi booking thực sự chuyển sang COMPLETED.
     */
    @Transactional
    public void recordBookingCompleted(
            BookingCompletedStatisticsRequest request) {

        validateBookingRequest(request);

        boolean alreadyProcessed = statisticEventRepository
                .existsByEventTypeAndReferenceId(
                        StatisticEventType.BOOKING_COMPLETED,
                        request.getBookingId());

        if (alreadyProcessed) {
            return;
        }

        com.service_service.entity.Service service = serviceRepository
                .findByIdForUpdate(request.getServiceId())
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy dịch vụ: "
                                + request.getServiceId()));

        service.setBookingCount(
                safeLong(service.getBookingCount()) + 1);

        service.setUpdatedAt(LocalDateTime.now());

        if (request.getPackageId() != null) {
            ServicePackage servicePackage = packageRepository
                    .findByIdForUpdate(request.getPackageId())
                    .orElseThrow(() -> new RuntimeException(
                            "Không tìm thấy gói dịch vụ: "
                                    + request.getPackageId()));

            validatePackageBelongsToService(
                    servicePackage,
                    service.getServiceId());

            servicePackage.setBookingCount(
                    safeLong(servicePackage.getBookingCount()) + 1);

            servicePackage.setUpdatedAt(LocalDateTime.now());

            packageRepository.save(servicePackage);
        }

        serviceRepository.save(service);

        statisticEventRepository.save(
                StatisticEvent.builder()
                        .eventType(StatisticEventType.BOOKING_COMPLETED)
                        .referenceId(request.getBookingId())
                        .serviceId(request.getServiceId())
                        .packageId(request.getPackageId())
                        .createdAt(LocalDateTime.now())
                        .build());
    }

    /**
     * Được gọi sau khi review đã moderation SAFE
     * và trạng thái review là VISIBLE.
     */
    @Transactional
    public void recordReviewCreated(
            ReviewCreatedStatisticsRequest request) {

        validateReviewRequest(request);

        boolean alreadyProcessed = statisticEventRepository
                .existsByEventTypeAndReferenceId(
                        StatisticEventType.REVIEW_CREATED,
                        request.getReviewId());

        if (alreadyProcessed) {
            return;
        }

        com.service_service.entity.Service service = serviceRepository
                .findByIdForUpdate(request.getServiceId())
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy dịch vụ: "
                                + request.getServiceId()));

        increaseReviewStatistics(
                service,
                request.getRating());

        service.setUpdatedAt(LocalDateTime.now());

        if (request.getPackageId() != null) {
            ServicePackage servicePackage = packageRepository
                    .findByIdForUpdate(request.getPackageId())
                    .orElseThrow(() -> new RuntimeException(
                            "Không tìm thấy gói dịch vụ: "
                                    + request.getPackageId()));

            validatePackageBelongsToService(
                    servicePackage,
                    service.getServiceId());

            increaseReviewStatistics(
                    servicePackage,
                    request.getRating());

            servicePackage.setUpdatedAt(LocalDateTime.now());

            packageRepository.save(servicePackage);
        }

        serviceRepository.save(service);

        statisticEventRepository.save(
                StatisticEvent.builder()
                        .eventType(StatisticEventType.REVIEW_CREATED)
                        .referenceId(request.getReviewId())
                        .serviceId(request.getServiceId())
                        .packageId(request.getPackageId())
                        .createdAt(LocalDateTime.now())
                        .build());
    }

    private void increaseReviewStatistics(
            com.service_service.entity.Service service,
            Integer rating) {

        long newRatingCount = safeLong(service.getRatingCount()) + 1;

        long newRatingSum = safeLong(service.getRatingSum()) + rating;

        service.setRatingCount(newRatingCount);
        service.setRatingSum(newRatingSum);
        service.setRatingAvg(calculateAverage(
                newRatingSum,
                newRatingCount));

        switch (rating) {
            case 1 -> service.setRating1Count(
                    safeLong(service.getRating1Count()) + 1);

            case 2 -> service.setRating2Count(
                    safeLong(service.getRating2Count()) + 1);

            case 3 -> service.setRating3Count(
                    safeLong(service.getRating3Count()) + 1);

            case 4 -> service.setRating4Count(
                    safeLong(service.getRating4Count()) + 1);

            case 5 -> service.setRating5Count(
                    safeLong(service.getRating5Count()) + 1);

            default -> throw new RuntimeException(
                    "Số sao phải từ 1 đến 5");
        }
    }

    private void increaseReviewStatistics(
            ServicePackage servicePackage,
            Integer rating) {

        long newRatingCount = safeLong(servicePackage.getRatingCount()) + 1;

        long newRatingSum = safeLong(servicePackage.getRatingSum()) + rating;

        servicePackage.setRatingCount(newRatingCount);
        servicePackage.setRatingSum(newRatingSum);
        servicePackage.setRatingAvg(calculateAverage(
                newRatingSum,
                newRatingCount));

        switch (rating) {
            case 1 -> servicePackage.setRating1Count(
                    safeLong(servicePackage.getRating1Count()) + 1);

            case 2 -> servicePackage.setRating2Count(
                    safeLong(servicePackage.getRating2Count()) + 1);

            case 3 -> servicePackage.setRating3Count(
                    safeLong(servicePackage.getRating3Count()) + 1);

            case 4 -> servicePackage.setRating4Count(
                    safeLong(servicePackage.getRating4Count()) + 1);

            case 5 -> servicePackage.setRating5Count(
                    safeLong(servicePackage.getRating5Count()) + 1);

            default -> throw new RuntimeException(
                    "Số sao phải từ 1 đến 5");
        }
    }

    private BigDecimal calculateAverage(
            long ratingSum,
            long ratingCount) {

        if (ratingCount <= 0) {
            return BigDecimal.ZERO;
        }

        return BigDecimal.valueOf(ratingSum)
                .divide(
                        BigDecimal.valueOf(ratingCount),
                        2,
                        RoundingMode.HALF_UP);
    }

    private long safeLong(Long value) {
        return value == null ? 0L : value;
    }

    private void validatePackageBelongsToService(
            ServicePackage servicePackage,
            Long serviceId) {

        if (servicePackage.getService() == null
                || !serviceId.equals(
                        servicePackage.getService().getServiceId())) {

            throw new RuntimeException(
                    "Gói dịch vụ không thuộc dịch vụ được yêu cầu");
        }
    }

    private void validateBookingRequest(
            BookingCompletedStatisticsRequest request) {

        if (request == null) {
            throw new RuntimeException(
                    "Dữ liệu thống kê booking không được để trống");
        }

        if (request.getBookingId() == null) {
            throw new RuntimeException("Thiếu bookingId");
        }

        if (request.getServiceId() == null) {
            throw new RuntimeException("Thiếu serviceId");
        }
    }

    private void validateReviewRequest(
            ReviewCreatedStatisticsRequest request) {

        if (request == null) {
            throw new RuntimeException(
                    "Dữ liệu thống kê review không được để trống");
        }

        if (request.getReviewId() == null) {
            throw new RuntimeException("Thiếu reviewId");
        }

        if (request.getServiceId() == null) {
            throw new RuntimeException("Thiếu serviceId");
        }

        if (request.getRating() == null
                || request.getRating() < 1
                || request.getRating() > 5) {

            throw new RuntimeException(
                    "Số sao đánh giá phải từ 1 đến 5");
        }
    }
}
