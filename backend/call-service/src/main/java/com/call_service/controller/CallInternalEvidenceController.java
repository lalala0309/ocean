package com.call_service.controller;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.call_service.dto.ArrivalCallEvidenceResponseDTO;
import com.call_service.service.CallEvidenceService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/calls/internal")
@RequiredArgsConstructor
public class CallInternalEvidenceController {

    private final CallEvidenceService callEvidenceService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    @GetMapping("/bookings/{bookingId}/arrival-evidence")
    public ArrivalCallEvidenceResponseDTO getArrivalEvidence(
            @PathVariable Long bookingId,

            @RequestParam Long callerId,

            @RequestParam Long receiverId,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String suppliedServiceKey
    ) {
        if (suppliedServiceKey == null
                || !internalServiceKey.equals(suppliedServiceKey)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Internal service key không hợp lệ"
            );
        }

        return callEvidenceService.getArrivalEvidence(
                bookingId,
                callerId,
                receiverId,
                from,
                to
        );
    }
}