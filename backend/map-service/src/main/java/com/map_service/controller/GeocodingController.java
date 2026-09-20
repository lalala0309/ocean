package com.map_service.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.map_service.client.GeocodingClientException;
import com.map_service.dto.AddressSuggestionDTO;
import com.map_service.dto.GeocodingLocationDTO;
import com.map_service.service.GeocodingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/map/geocoding")
@RequiredArgsConstructor
public class GeocodingController {

    private final GeocodingService geocodingService;

    // =====================================================
    // AUTOCOMPLETE
    // =====================================================

    @GetMapping("/autocomplete")
    public ResponseEntity<
            List<AddressSuggestionDTO>
    > autocomplete(

            @RequestParam
            String input,

            @RequestParam(required = false)
            Double latitude,

            @RequestParam(required = false)
            Double longitude
    ) {

        return ResponseEntity.ok(
                geocodingService.autocomplete(
                        input,
                        latitude,
                        longitude
                )
        );
    }

    // =====================================================
    // PLACE DETAIL
    // =====================================================

    @GetMapping("/place-detail")
    public ResponseEntity<
            GeocodingLocationDTO
    > placeDetail(

            @RequestParam
            String placeId
    ) {

        return ResponseEntity.ok(
                geocodingService.getPlaceDetail(
                        placeId
                )
        );
    }

    // =====================================================
    // ADDRESS -> COORDINATES
    // =====================================================

    @GetMapping("/forward")
    public ResponseEntity<
            GeocodingLocationDTO
    > forward(

            @RequestParam
            String address
    ) {

        return ResponseEntity.ok(
                geocodingService.forwardGeocode(
                        address
                )
        );
    }

    // =====================================================
    // COORDINATES -> ADDRESS
    // =====================================================

    @GetMapping("/reverse")
    public ResponseEntity<
            GeocodingLocationDTO
    > reverse(

            @RequestParam
            Double latitude,

            @RequestParam
            Double longitude
    ) {

        return ResponseEntity.ok(
                geocodingService.reverseGeocode(
                        latitude,
                        longitude
                )
        );
    }

    /*
     * Chỉ bắt exception của controller này.
     * Không dùng RestControllerAdvice,
     * tránh ảnh hưởng API Map cũ.
     */

    @ExceptionHandler(
            IllegalArgumentException.class
    )
    public ResponseEntity<
            Map<String, Object>
    > handleBadRequest(
            IllegalArgumentException exception
    ) {

        return ResponseEntity
                .badRequest()
                .body(
                        Map.of(
                                "success",
                                false,
                                "message",
                                safeMessage(
                                        exception,
                                        "Dữ liệu không hợp lệ."
                                )
                        )
                );
    }

    @ExceptionHandler(
            GeocodingClientException.class
    )
    public ResponseEntity<
            Map<String, Object>
    > handleGeocodingError(
            GeocodingClientException exception
    ) {

        return ResponseEntity
                .status(
                        HttpStatus.BAD_GATEWAY
                )
                .body(
                        Map.of(
                                "success",
                                false,
                                "message",
                                safeMessage(
                                        exception,
                                        "Không thể lấy dữ liệu địa chỉ."
                                )
                        )
                );
    }

    private String safeMessage(
            Exception exception,
            String fallback
    ) {

        String message =
                exception.getMessage();

        return message == null ||
                message.isBlank()
                ? fallback
                : message;
    }
}