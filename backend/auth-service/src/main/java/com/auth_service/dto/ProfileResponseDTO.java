package com.auth_service.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ProfileResponseDTO {
    private Long          authId;
    private String        fullName;
    private String        email;
    private String        phone;
    private String        gender;
    private LocalDate     dateOfBirth;
    private String        avatarUrl;
    private String        coverUrl;
    private String        status;
    private LocalDateTime updatedAt;
    private LocalDateTime createdAt;
    private Integer reputationScore;
    private Boolean codAllowed;
    private Boolean bookingBlocked;
    private LocalDateTime bookingBlockedUntil;
}