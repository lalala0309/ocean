
package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import com.search_service.dto.RouteDistanceRequestDTO;
import com.search_service.dto.RouteDistanceResponseDTO;

@FeignClient(
        name = "MAP-SERVICE",
        contextId = "mapRouteClient"
)
public interface MapRouteClient {

    @PostMapping("/api/map/internal/routes/distances")
    List<RouteDistanceResponseDTO> calculateDistances(
            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey,

            @RequestBody
            RouteDistanceRequestDTO request
    );
}
