package com.moderation_service.dto.ai;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiImageScanResponseDTO {

    private BigDecimal adultContentScore;

    private Boolean nudityDetected;

    private BigDecimal violenceScore;

    private BigDecimal bloodScore;

    private BigDecimal goreScore;

    private BigDecimal deadBodyScore;

    private BigDecimal weaponScore;

    private BigDecimal horrorScore;

    private BigDecimal confidenceScore;

    private Boolean isSafe;

    private String decision;

    private String objectDetected;
}
