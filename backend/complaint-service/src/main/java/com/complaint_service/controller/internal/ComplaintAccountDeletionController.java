
package com.complaint_service.controller.internal;

import com.complaint_service.service.ComplaintDeletionCheckService;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/internal/account-deletion")
@RequiredArgsConstructor
public class ComplaintAccountDeletionController {

    private final ComplaintDeletionCheckService service;

    @Value("${ocean.deletion.internal-token}")
    private String internalToken;

    @GetMapping("/customers/{customerId}")
    public ComplaintDeletionCheckService.CheckResponse check(
            @PathVariable Long customerId,
            @RequestHeader(
                    value = "X-Internal-Token",
                    required = false
            ) String token
    ) {
        verifyInternalToken(token);
        return service.check(customerId);
    }

    private void verifyInternalToken(String token) {
        byte[] expected = internalToken.getBytes(
                StandardCharsets.UTF_8
        );

        byte[] provided = token == null
                ? new byte[0]
                : token.getBytes(StandardCharsets.UTF_8);

        if (!MessageDigest.isEqual(expected, provided)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Internal access denied"
            );
        }
    }
}
