package com.recommendation_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.recommendation_service.dto.BookingRecommendationDTO;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingServiceClient {

    @GetMapping(
            "/api/bookings/internal/recommendation/customer/{customerId}"
    )
    List<BookingRecommendationDTO>
            getCompletedBookingsForRecommendation(
                    @PathVariable("customerId") Long customerId
            );
}