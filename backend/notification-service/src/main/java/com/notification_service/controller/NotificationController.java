package com.notification_service.controller;

import org.springframework.http.ResponseEntity;

import org.springframework.security.core.annotation.AuthenticationPrincipal;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;

import com.notification_service.dto.response.CustomerNotificationDTO;
import com.notification_service.dto.response.NotificationListResponseDTO;
import com.notification_service.dto.response.NotificationReadAllResponseDTO;
import com.notification_service.dto.response.NotificationUnreadCountDTO;

import com.notification_service.service.NotificationService;

import lombok.RequiredArgsConstructor;


@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;


    // =========================================================
    // GET NOTIFICATION LIST
    // =========================================================

    @GetMapping
    public ResponseEntity<NotificationListResponseDTO>
    getNotifications(

            @AuthenticationPrincipal
            JwtUser currentUser,

            @RequestParam(
                    required = false
            )
            String category,

            @RequestParam(
                    required = false
            )
            Boolean isRead,

            @RequestParam(
                    defaultValue = "0"
            )
            int page,

            @RequestParam(
                    defaultValue = "20"
            )
            int size

    ) {

        Long userId =
                currentUser.authId();


        NotificationListResponseDTO response =
                notificationService
                        .getNotifications(
                                userId,
                                category,
                                isRead,
                                page,
                                size
                        );


        return ResponseEntity.ok(
                response
        );
    }


    // =========================================================
    // PAYMENT HISTORY OF ONE BOOKING
    // =========================================================

    @GetMapping("/by-booking/{bookingId}")
    public ResponseEntity<java.util.List<CustomerNotificationDTO>>
    getBookingPaymentHistory(

            @AuthenticationPrincipal
            JwtUser currentUser,

            @PathVariable
            Long bookingId

    ) {

        return ResponseEntity.ok(
                notificationService
                        .getBookingPaymentHistory(
                                currentUser.authId(),
                                bookingId
                        )
        );
    }


    // =========================================================
    // GET UNREAD COUNT
    // =========================================================

    @GetMapping("/unread-count")
    public ResponseEntity<NotificationUnreadCountDTO>
    getUnreadCount(

            @AuthenticationPrincipal
            JwtUser currentUser

    ) {

        Long userId =
                currentUser.authId();


        NotificationUnreadCountDTO response =
                notificationService
                        .getUnreadCount(
                                userId
                        );


        return ResponseEntity.ok(
                response
        );
    }


    // =========================================================
    // GET NOTIFICATION DETAIL
    // =========================================================

    @GetMapping("/{notificationId}")
    public ResponseEntity<CustomerNotificationDTO>
    getNotificationDetail(

            @AuthenticationPrincipal
            JwtUser currentUser,

            @PathVariable
            Long notificationId

    ) {

        Long userId =
                currentUser.authId();


        CustomerNotificationDTO response =
                notificationService
                        .getNotificationDetail(
                                userId,
                                notificationId
                        );


        return ResponseEntity.ok(
                response
        );
    }


    // =========================================================
    // MARK ONE AS READ
    // =========================================================

    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<CustomerNotificationDTO>
    markAsRead(

            @AuthenticationPrincipal
            JwtUser currentUser,

            @PathVariable
            Long notificationId

    ) {

        Long userId =
                currentUser.authId();


        CustomerNotificationDTO response =
                notificationService
                        .markAsRead(
                                userId,
                                notificationId
                        );


        return ResponseEntity.ok(
                response
        );
    }


    // =========================================================
    // MARK ALL AS READ
    // =========================================================

    @PatchMapping("/read-all")
    public ResponseEntity<NotificationReadAllResponseDTO>
    markAllAsRead(

            @AuthenticationPrincipal
            JwtUser currentUser

    ) {

        Long userId =
                currentUser.authId();


        NotificationReadAllResponseDTO response =
                notificationService
                        .markAllAsRead(
                                userId
                        );


        return ResponseEntity.ok(
                response
        );
    }
}