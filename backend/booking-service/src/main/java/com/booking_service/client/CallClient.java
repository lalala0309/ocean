package com.booking_service.client;

import java.time.LocalDateTime;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

import com.booking_service.dto.call.ArrivalCallEvidenceResponseDTO;

@FeignClient(name = "CALL-SERVICE")
public interface CallClient {

    @GetMapping(
            "/api/calls/internal/bookings/{bookingId}/arrival-evidence"
    )
    ArrivalCallEvidenceResponseDTO getArrivalEvidence(
            @PathVariable("bookingId")
            Long bookingId,

            @RequestParam("callerId")
            Long callerId,

            @RequestParam("receiverId")
            Long receiverId,

            @RequestParam("from")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam("to")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey
    );
}