package com.review_service.dto.moderation;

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
public class ReviewModerationResponseDTO {
    private Boolean isSafe;
    private String decision;
    private Long moderationLogId;

    private BigDecimal toxicityScore;
    private BigDecimal spamScore;
    private BigDecimal hateSpeechScore;

    private BigDecimal violenceScore;
    private BigDecimal bloodScore;
    private BigDecimal goreScore;
    private BigDecimal deadBodyScore;
    private BigDecimal weaponScore;
    private BigDecimal horrorScore;
    private BigDecimal adultContentScore;

    private BigDecimal confidenceScore;
}
