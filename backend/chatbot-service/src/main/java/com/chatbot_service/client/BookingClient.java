package com.chatbot_service.client;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
@RequiredArgsConstructor
public class BookingClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.booking-service-url}")
    private String bookingServiceUrl;

    public Object createBooking(Object body) {
        return webClientBuilder.build()
                .post()
                .uri(bookingServiceUrl + "/api/bookings")
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }

    public Object getMyBookings(Long customerId) {
        return webClientBuilder.build()
                .get()
                .uri(bookingServiceUrl + "/api/bookings/customer/{customerId}", customerId)
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }

    public Object getCustomerBookings(Long customerId) {
        return getMyBookings(customerId);
    }

    // Gửi kèm customerId qua header X-User-Id để booking-service
    // tự kiểm tra bookingId có thuộc về customerId này không.
    // QUAN TRỌNG: booking-service PHẢI enforce check này ở phía nó,
    // nếu không việc gửi header này chỉ mang tính hình thức.
    public Object getBookingDetail(Long bookingId, Long customerId) {
        return webClientBuilder.build()
                .get()
                .uri(bookingServiceUrl + "/api/bookings/{bookingId}", bookingId)
                .header("X-User-Id", customerId == null ? "" : String.valueOf(customerId))
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }

    public Object getBookingDetail(Long bookingId) {
        return getBookingDetail(bookingId, null);
    }

    public Object getBookingStatus(Long bookingId, Long customerId) {
        return getBookingDetail(bookingId, customerId);
    }

    public Object cancelBooking(Long bookingId) {
        return webClientBuilder.build()
                .put()
                .uri(bookingServiceUrl + "/api/bookings/{bookingId}/cancel", bookingId)
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }

    public Object cancelBooking(Long bookingId, Long customerId) {
        return webClientBuilder.build()
                .put()
                .uri(bookingServiceUrl + "/api/bookings/{bookingId}/cancel", bookingId)
                .header("X-User-Id", customerId == null ? "" : String.valueOf(customerId))
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }
}