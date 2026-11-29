
package com.auth_service.client;

import com.auth_service.config.DeletionFeignConfig;
import com.auth_service.dto.deletion.DeletionCheckResponse;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(
        name = "complaint-service",
        contextId = "complaintDeletionClient",
        configuration = DeletionFeignConfig.class
)
public interface ComplaintDeletionClient {

    @GetMapping(
        "/internal/account-deletion/customers/{customerId}"
    )
    DeletionCheckResponse checkDeletion(
            @PathVariable("customerId") Long customerId,
            @RequestHeader("X-Internal-Token") String internalToken
    );
}
