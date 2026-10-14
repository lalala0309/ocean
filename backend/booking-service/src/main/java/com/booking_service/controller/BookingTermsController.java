package com.booking_service.controller;

import com.booking_service.dto.BookingTermsResponseDTO;
import com.booking_service.service.BookingTermsService;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings/terms")
@RequiredArgsConstructor
public class BookingTermsController {

    private final BookingTermsService bookingTermsService;

    @GetMapping("/current")
    public BookingTermsResponseDTO getCurrentTerms() {
        return bookingTermsService.getCurrentTerms();
    }
}