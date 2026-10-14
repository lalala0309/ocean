package com.booking_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BookingTermsResponseDTO {

    private String type;

    private String version;

    private String title;

    private String content;
}