
package com.service_service.controller;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.service_service.dto.BookingPackagePriceDTO;
import com.service_service.service.BookingPackagePriceService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/internal/booking")
@RequiredArgsConstructor
public class BookingPackagePriceInternalController {

    private final BookingPackagePriceService
            bookingPackagePriceService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    @GetMapping("/packages/{packageId}/price")
    public BookingPackagePriceDTO getPackagePrice(
            @PathVariable Long packageId,

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            ) String suppliedKey
    ) {

        if (internalServiceKey == null
                || internalServiceKey.isBlank()
                || suppliedKey == null
                || suppliedKey.isBlank()
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(
                                StandardCharsets.UTF_8
                        ),
                        suppliedKey.getBytes(
                                StandardCharsets.UTF_8
                        )
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Internal service key không hợp lệ"
            );
        }

        return bookingPackagePriceService.get(packageId);
    }
}
