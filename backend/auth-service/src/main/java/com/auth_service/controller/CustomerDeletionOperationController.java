
package com.auth_service.controller;

import com.auth_service.service.CustomerDeletionOperationService;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/api/auth/internal/deletion-operations")
@RequiredArgsConstructor
public class CustomerDeletionOperationController {

    private final CustomerDeletionOperationService service;

    @Value("${ocean.deletion.internal-token}")
    private String internalToken;

    @PutMapping("/{operationId}")
    public void begin(
            @PathVariable String operationId,
            @RequestParam Long customerId,
            @RequestHeader(
                    value = "X-Internal-Token",
                    required = false
            ) String token
    ) {
        verify(token);
        service.begin(operationId, customerId);
    }

    @DeleteMapping("/{operationId}")
    public void finish(
            @PathVariable String operationId,
            @RequestHeader(
                    value = "X-Internal-Token",
                    required = false
            ) String token
    ) {
        verify(token);
        service.finish(operationId);
    }

    private void verify(String provided) {
        if (internalToken == null
                || internalToken.isBlank()
                || provided == null
                || !MessageDigest.isEqual(
                        internalToken.getBytes(StandardCharsets.UTF_8),
                        provided.getBytes(StandardCharsets.UTF_8)
                )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Internal access denied."
            );
        }
    }
}
