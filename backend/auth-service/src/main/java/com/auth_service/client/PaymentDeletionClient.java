
package com.auth_service.client;

import com.auth_service.config.DeletionFeignConfig;
import com.auth_service.dto.deletion.DeletionCheckResponse;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(
        name = "payment-service",
        contextId = "paymentDeletionClient",
        configuration = DeletionFeignConfig.class
)
public interface PaymentDeletionClient {

    @GetMapping(
        "/internal/account-deletion/customers/{customerId}"
    )
    DeletionCheckResponse checkDeletion(
            @PathVariable("customerId") Long customerId,
            @RequestHeader("X-Internal-Token") String internalToken
    );
}
