package com.moderation_service.dto.chat;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ChatModerationResponseDTO {

    private Boolean allowed;
    private String decision;
    private Long moderationLogId;

    private BigDecimal toxicityScore;
    private BigDecimal spamScore;
    private BigDecimal hateSpeechScore;

    private BigDecimal violenceScore;
    private BigDecimal bloodScore;
    private BigDecimal deadBodyScore;
    private BigDecimal weaponScore;
    private BigDecimal horrorScore;
    private BigDecimal adultContentScore;
    private BigDecimal goreScore;
    private BigDecimal confidenceScore;
}
