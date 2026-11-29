
package com.payment_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(
        name = "AUTH-SERVICE",
        contextId = "paymentCustomerDeletionOperationClient"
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
