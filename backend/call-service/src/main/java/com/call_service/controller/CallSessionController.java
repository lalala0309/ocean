package com.call_service.controller;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import com.call_service.dto.CallSessionResponseDTO;
import com.call_service.dto.CreateCallRequestDTO;
import com.call_service.service.CallSessionService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/calls")
@RequiredArgsConstructor
public class CallSessionController {

    private final CallSessionService callSessionService;

    @PostMapping
    public ResponseEntity<CallSessionResponseDTO>
    createCall(
            @Valid
            @RequestBody
            CreateCallRequestDTO requestDTO,

            @RequestHeader(
                    HttpHeaders.AUTHORIZATION
            )
            String authorizationHeader
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        callSessionService.createCallSession(
                                requestDTO.bookingId(),
                                requestDTO.callType(),
                                authorizationHeader,
                                requestDTO.socketSessionId()
                        )
                );
    }

    @GetMapping("/{callSessionId}")
    public ResponseEntity<CallSessionResponseDTO>
    getCall(
            @PathVariable Long callSessionId
    ) {
        return ResponseEntity.ok(
                callSessionService.getCallSession(
                        callSessionId
                )
        );
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<List<CallSessionResponseDTO>>
    getBookingCallHistory(
            @PathVariable Long bookingId,

            @RequestHeader(
                    HttpHeaders.AUTHORIZATION
            )
            String authorizationHeader
    ) {
        return ResponseEntity.ok(
                callSessionService.getBookingCallHistory(
                        bookingId,
                        authorizationHeader
                )
        );
    }

    @GetMapping("/active")
    public ResponseEntity<CallSessionResponseDTO>
    getMyActiveCall(

            @RequestHeader(
                    value = "X-Call-Socket-Session",
                    required = false
            )
            String socketSessionId

    ) {
        CallSessionResponseDTO activeCall =
                callSessionService.getMyActiveCall(
                        socketSessionId
                );

        if (activeCall == null) {
            return ResponseEntity
                    .noContent()
                    .build();
        }

        return ResponseEntity.ok(
                activeCall
        );
    }
}