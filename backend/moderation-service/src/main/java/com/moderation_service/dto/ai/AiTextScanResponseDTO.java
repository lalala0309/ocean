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
public class AiTextScanResponseDTO {
    private BigDecimal toxicityScore;
    private BigDecimal spamScore;
    private BigDecimal hateSpeechScore;
    private BigDecimal confidenceScore;
    private Boolean isSafe;
    private String decision;
    private String detectedLanguage;
    private String reason;
}
