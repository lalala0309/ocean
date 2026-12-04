package com.booking_service.client;

import org.springframework.web.bind.annotation.RequestParam;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import com.booking_service.dto.ProviderServiceAreaCheckDTO;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import com.booking_service.dto.EmployeeAssignmentStatusDTO;
import com.booking_service.dto.ProviderCallIdentityResponseDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.client.ProviderBookingCompletedRequest;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

        @GetMapping("/api/providers/profile/public/{profileId}")
        ProviderProfileResponseDTO getProvider(
                @PathVariable("profileId") Long profileId
        );

    @GetMapping("/api/providers/working-hours/{userId}/scheduled-availability")
    Boolean checkScheduledAvailability(
             @PathVariable("userId") Long userId,
             @RequestParam("scheduledTime") String scheduledTime,
            @RequestParam("durationMinutes") Integer durationMinutes
    );

    @GetMapping("/api/providers/internal/{providerId}/employees/{employeeId}/assignment-status")
    EmployeeAssignmentStatusDTO getEmployeeAssignmentStatus(
            @PathVariable("providerId") Long providerId,
            @PathVariable("employeeId") Long employeeId);

    @GetMapping("/api/providers/internal/{providerId}/employees/{employeeId}/scheduled-availability")
    EmployeeAssignmentStatusDTO getEmployeeScheduledAvailability(
            @PathVariable("providerId") Long providerId,
            @PathVariable("employeeId") Long employeeId,
            @RequestParam("scheduledTime") String scheduledTime,
            @RequestParam("durationMinutes") Integer durationMinutes
    );

    @PostMapping("/api/providers/internal/statistics/booking-completed")
    void recordBookingCompleted(
            @RequestBody ProviderBookingCompletedRequest request);

    @GetMapping("/api/providers/internal/{profileId}/call-identity")
    ProviderCallIdentityResponseDTO getProviderCallIdentity(
            @PathVariable("profileId") Long profileId);


        /**
         * Kiem tra Provider co phuc vu tai xa/phuong
         * da duoc AREA-SERVICE xac dinh hay khong.
         *
         * providerId = ProviderProfile.profileId.
         */
        @GetMapping("/api/providers/internal/areas/check")
        ProviderServiceAreaCheckDTO checkServiceArea(

                @RequestHeader("X-Internal-Service-Key")
                String internalServiceKey,

                @RequestParam("providerId")
                Long providerId,

                @RequestParam("provinceCode")
                String provinceCode,

                @RequestParam("communeCode")
                String communeCode
        );

}