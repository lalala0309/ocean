package com.booking_service.dto;

public record BookingCallAccessResponseDTO(

        Long bookingId,

        Long customerId,

        Long executorId,

        String executorType,

        String bookingStatus,

        boolean participant,

        boolean canCreateCall

) {
}