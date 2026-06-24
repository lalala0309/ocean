package com.provider_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    @GetMapping("/api/bookings/internal/busy-employees")
    List<Long> getBusyEmployeeIds(
            @RequestParam("employeeIds") List<Long> employeeIds);
}
