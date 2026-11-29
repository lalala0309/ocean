
package com.booking_service.client;

import com.booking_service.dto.CoordinateAreaResponseDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "AREA-SERVICE")
public interface AreaClient {

    /**
     * Chuyen toa do GPS thanh ma tinh/xa.
     *
     * Goi AREA-SERVICE qua Eureka.
     */
    @GetMapping("/api/areas/coordinates/resolve")
    CoordinateAreaResponseDTO resolveCoordinates(

            @RequestParam("latitude") Double latitude,

            @RequestParam("longitude") Double longitude
    );
}
