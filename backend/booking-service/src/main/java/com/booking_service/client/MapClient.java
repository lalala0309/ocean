package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

import com.booking_service.dto.map.ArrivalCheckResponseDTO;

@FeignClient(name = "MAP-SERVICE")
public interface MapClient {

    @GetMapping("/api/map/tracking/{bookingId}/arrival-check")
    ArrivalCheckResponseDTO checkArrival(
            @PathVariable("bookingId")
            Long bookingId,

            @RequestHeader(HttpHeaders.AUTHORIZATION)
            String authorization
    );
}