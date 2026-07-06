package com.chatbot_service.client;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class BookingClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.booking-service-url}")
    private String bookingServiceUrl;

    /**
     * Lấy danh sách booking của khách hàng
     */
    public Object getMyBookings(Long userId) {
        try {
            System.out.println("BOOKING CLIENT USER = " + userId);

            return webClientBuilder.build()
                    .get()
                    .uri(
                            bookingServiceUrl + "/api/bookings/customer/{customerId}",
                            userId
                    )
                    .retrieve()
                    .bodyToMono(Object.class)
                    .block();

        } catch (Exception e) {
            return Map.of(
                    "message", "Không thể lấy danh sách lịch đặt lúc này.",
                    "error", e.getMessage()
            );
        }
    }

    /**
     * Lấy trạng thái booking
     */
    public Object getBookingStatus(Long userId, Long bookingId) {
        try {
            return webClientBuilder.build()
                    .get()
                    .uri(
                            bookingServiceUrl + "/api/bookings/{bookingId}",
                            bookingId
                    )
                    .retrieve()
                    .bodyToMono(Object.class)
                    .block();

        } catch (Exception e) {
            return Map.of(
                    "message", "Không thể kiểm tra trạng thái đơn lúc này.",
                    "bookingId", bookingId,
                    "error", e.getMessage()
            );
        }
    }

    /**
     * Lấy chi tiết booking
     */
    public Object getBookingDetail(Long userId, Long bookingId) {
        try {
            return webClientBuilder.build()
                    .get()
                    .uri(
                            bookingServiceUrl + "/api/bookings/{bookingId}",
                            bookingId
                    )
                    .retrieve()
                    .bodyToMono(Object.class)
                    .block();

        } catch (Exception e) {
            return Map.of(
                    "message", "Không thể lấy chi tiết lịch đặt lúc này.",
                    "bookingId", bookingId,
                    "error", e.getMessage()
            );
        }
    }

    /**
     * Hủy booking
     */
    public Object cancelBooking(Long userId, Long bookingId) {
        try {
            return webClientBuilder.build()
                    .put()
                    .uri(
                            bookingServiceUrl + "/api/bookings/{bookingId}/cancel",
                            bookingId
                    )
                    .retrieve()
                    .bodyToMono(Object.class)
                    .block();

        } catch (Exception e) {
            return Map.of(
                    "message", "Không thể hủy lịch đặt lúc này.",
                    "bookingId", bookingId,
                    "error", e.getMessage()
            );
        }
    }
}