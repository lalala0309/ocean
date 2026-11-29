
package com.complaint_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(
        name = "auth-service",
        contextId = "complaintCustomerDeletionOperationClient",
        url = "${auth-service.url:http://localhost:8081}"
)
public interface CustomerDeletionOperationClient {

    @PutMapping(
            "/api/auth/internal/deletion-operations/{operationId}"
    )
    void begin(
            @PathVariable("operationId") String operationId,
            @RequestParam("customerId") Long customerId,
            @RequestHeader("X-Internal-Token") String token
    );

    @DeleteMapping(
            "/api/auth/internal/deletion-operations/{operationId}"
    )
    void finish(
            @PathVariable("operationId") String operationId,
            @RequestHeader("X-Internal-Token") String token
    );
}
