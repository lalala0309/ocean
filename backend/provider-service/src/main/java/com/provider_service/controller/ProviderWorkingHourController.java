package com.provider_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;

import java.time.LocalDateTime;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;

import com.provider_service.dto.ProviderWorkingHourResponseDTO;
import com.provider_service.dto.UpdateWorkingHoursRequestDTO;
import com.provider_service.service.ProviderWorkingHourService;
import java.time.LocalDate;
import com.provider_service.dto.AvailableSlotsResponseDTO;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/working-hours")
@RequiredArgsConstructor
public class ProviderWorkingHourController {

    private final ProviderWorkingHourService providerWorkingHourService;

    /**
     * Lấy lịch hoạt động của provider.
     *
     * Nếu chưa có lịch, service sẽ tự tạo mặc định:
     * Thứ 2 -> Chủ nhật: 08:00 - 20:00.
     */
    @GetMapping("/{userId}")
    public ResponseEntity<List<ProviderWorkingHourResponseDTO>> getWorkingHours(
            @PathVariable Long userId
    ) {

        return ResponseEntity.ok(
                providerWorkingHourService.getWorkingHours(userId)
        );
    }

    /**
     * Cập nhật toàn bộ lịch hoạt động trong tuần.
     */
    @PutMapping("/{userId}")
    public ResponseEntity<List<ProviderWorkingHourResponseDTO>> updateWorkingHours(
            @PathVariable Long userId,
            @RequestBody UpdateWorkingHoursRequestDTO request
    ) {

        return ResponseEntity.ok(
                providerWorkingHourService.updateWorkingHours(
                        userId,
                        request
                )
        );
    }

    @GetMapping("/{userId}/within-working-hours")
    public ResponseEntity<Boolean> isWithinWorkingHours(
            @PathVariable Long userId
    ) {

        return ResponseEntity.ok(
                providerWorkingHourService.isWithinWorkingHours(userId)
        );
    }

    @GetMapping("/{userId}/currently-open")
    public ResponseEntity<Boolean> isCurrentlyOpen(
            @PathVariable Long userId
    ) {

        return ResponseEntity.ok(
                providerWorkingHourService.isCurrentlyOpen(userId)
        );
    }

    @GetMapping("/{userId}/scheduled-availability")
    public ResponseEntity<Boolean> checkScheduledAvailability(
                @PathVariable Long userId,

                @RequestParam
                @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                LocalDateTime scheduledTime,

                @RequestParam Integer durationMinutes
        ) {
        return ResponseEntity.ok(
                providerWorkingHourService.isAvailableForScheduledBooking(
                        userId,
                        scheduledTime,
                        durationMinutes
                )
        );
    }

    
        @GetMapping("/{userId}/available-slots")
        public ResponseEntity<AvailableSlotsResponseDTO> getAvailableSlots(
                @PathVariable Long userId,

                @RequestParam
                @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                LocalDate date,

                @RequestParam Integer durationMinutes
        ) {
        return ResponseEntity.ok(
                providerWorkingHourService.getAvailableSlots(
                        userId,
                        date,
                        durationMinutes
                )
        );
        }

}