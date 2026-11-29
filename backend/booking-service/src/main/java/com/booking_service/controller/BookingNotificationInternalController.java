package com.booking_service.controller;

import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.notification.BookingStaffNearbyRequestDTO;
import com.booking_service.dto.notification.BookingReviewCreatedRequestDTO;
import com.booking_service.service.BookingNotificationCommandService;

import lombok.RequiredArgsConstructor;


@RestController
@RequestMapping(
        "/internal/bookings"
)
@RequiredArgsConstructor
public class BookingNotificationInternalController {

    private static final String INTERNAL_KEY_HEADER =
            "X-Internal-Service-Key";


    private final BookingNotificationCommandService
            notificationCommandService;


    @Value("${internal.service-key}")
    private String internalServiceKey;


    // =========================================================
    // STAFF NEARBY
    // =========================================================

    /**
     * Internal API:
     *
     * MAP-SERVICE
     *      ->
     * BOOKING-SERVICE
     *
     * Không expose qua Gateway.
     */
    @PostMapping(
            "/{bookingId}/notifications/staff-nearby"
    )
    public ResponseEntity<Void> notifyStaffNearby(

            @PathVariable
            Long bookingId,

            @RequestHeader(
                    value = INTERNAL_KEY_HEADER,
                    required = false
            )
            String serviceKey,

            @RequestBody(
                    required = false
            )
            BookingStaffNearbyRequestDTO request
    ) {

        // =====================================================
        // INTERNAL AUTH
        // =====================================================

        if (
                serviceKey == null
                ||
                serviceKey.isBlank()
                ||
                !Objects.equals(
                        internalServiceKey,
                        serviceKey
                )
        ) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Internal service key không hợp lệ"
            );
        }


        // =====================================================
        // COMMAND
        // =====================================================

        notificationCommandService
                .notifyStaffNearby(
                        bookingId,
                        request
                );


        /*
         * Không cần response body.
         *
         * 204 nghĩa là Booking Service đã nhận command
         * và xử lý thành công.
         */
        return ResponseEntity
                .noContent()
                .build();
    }

    // =========================================================
    // REVIEW CREATED
    // =========================================================

    /**
     * Internal API: REVIEW-SERVICE -> BOOKING-SERVICE.
     * Không expose qua Gateway.
     */
    @PostMapping("/{bookingId}/notifications/review-created")
    public ResponseEntity<Void> notifyReviewCreated(

            @PathVariable
            Long bookingId,

            @RequestHeader(
                    value = INTERNAL_KEY_HEADER,
                    required = false
            )
            String serviceKey,

            @RequestBody
            BookingReviewCreatedRequestDTO request
    ) {

        if (
                serviceKey == null
                || serviceKey.isBlank()
                || !Objects.equals(internalServiceKey, serviceKey)
        ) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Internal service key không hợp lệ"
            );
        }

        notificationCommandService.notifyReviewCreated(
                bookingId,
                request == null ? null : request.getReviewId(),
                request == null ? null : request.getRating()
        );

        return ResponseEntity.noContent().build();
    }
}