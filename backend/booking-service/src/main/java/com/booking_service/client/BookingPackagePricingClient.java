
package com.booking_service.client;

import com.booking_service.dto.travel.BookingPackagePriceDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(
        name = "SERVICE-SERVICE",
        contextId = "bookingPackagePricingClient"
)
public interface BookingPackagePricingClient {

    @GetMapping(
            "/api/services/internal/booking/packages/{packageId}/price"
    )
    BookingPackagePriceDTO getPrice(
            @PathVariable("packageId") Long packageId,

            @RequestHeader("X-Internal-Service-Key")
            String internalKey
    );
}
