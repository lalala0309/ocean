package com.call_service.client;

import com.call_service.dto.BookingCallAccessResponseDTO;
import com.call_service.exception.CallConflictException;
import com.call_service.exception.CallForbiddenException;
import com.call_service.exception.ResourceNotFoundException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;

@Component
public class BookingClient {

    private static final Duration REQUEST_TIMEOUT =
            Duration.ofSeconds(10);

    private final WebClient webClient;

    private final String bookingServiceUrl;

    public BookingClient(
            WebClient.Builder webClientBuilder,

            @Value("${services.booking-service-url}")
            String bookingServiceUrl
    ) {

        this.webClient =
                webClientBuilder.build();

        this.bookingServiceUrl =
                bookingServiceUrl;
    }

    public BookingCallAccessResponseDTO getCallAccess(
            Long bookingId,
            String authorizationHeader
    ) {

        if (authorizationHeader == null
                || !authorizationHeader.startsWith(
                        "Bearer "
                )) {

            throw new CallForbiddenException(
                    "Thiếu JWT hợp lệ"
            );
        }

        return webClient
                .get()

                .uri(
                        bookingServiceUrl
                                + "/api/bookings/{bookingId}/call-access",
                        bookingId
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorizationHeader
                )

                .retrieve()

                .onStatus(
                        status ->
                                status.value() == 401
                                        || status.value() == 403,

                        response ->
                                response
                                        .bodyToMono(String.class)
                                        .defaultIfEmpty(
                                                "Không có quyền truy cập booking"
                                        )
                                        .map(
                                                CallForbiddenException::new
                                        )
                )

                .onStatus(
                        status ->
                                status.value() == 404,

                        response ->
                                response
                                        .bodyToMono(String.class)
                                        .defaultIfEmpty(
                                                "Không tìm thấy booking"
                                        )
                                        .map(
                                                ResourceNotFoundException::new
                                        )
                )

                .onStatus(
                        status ->
                                status.value() == 409,

                        response ->
                                response
                                        .bodyToMono(String.class)
                                        .defaultIfEmpty(
                                                "Booking không thể tạo cuộc gọi"
                                        )
                                        .map(
                                                CallConflictException::new
                                        )
                )

                .onStatus(
                        status ->
                                status.is5xxServerError(),

                        response ->
                                response
                                        .bodyToMono(String.class)
                                        .defaultIfEmpty(
                                                "Booking Service gặp lỗi"
                                        )
                                        .map(
                                                IllegalStateException::new
                                        )
                )

                .bodyToMono(
                        BookingCallAccessResponseDTO.class
                )

                .timeout(
                        REQUEST_TIMEOUT
                )

                .block();
    }
}