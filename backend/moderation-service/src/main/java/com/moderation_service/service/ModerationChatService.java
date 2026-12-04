package com.moderation_service.service;

import org.springframework.stereotype.Service;

import com.moderation_service.dto.chat.ChatModerationRequestDTO;
import com.moderation_service.dto.chat.ChatModerationResponseDTO;

import lombok.RequiredArgsConstructor;

/** BE10/DB12: điều phối ngoài transaction, giữ nguyên hợp đồng Chat. */
@Service
@RequiredArgsConstructor
public class ModerationChatService {
    private final ModerationExecutionService execution;

    public ChatModerationResponseDTO moderateChat(ChatModerationRequestDTO request) {
        var r = execution.execute(ModerationExecutionService.Kind.CHAT,
                request.getRoomId(), request.getSenderId(), request.getContent(), request.getImageUrls());
        return ChatModerationResponseDTO.builder()
                .allowed(r.allowed()).decision(r.decision.name()).moderationLogId(r.logId)
                .toxicityScore(r.toxicity).spamScore(r.spam).hateSpeechScore(r.hate)
                .violenceScore(r.violence).bloodScore(r.blood).goreScore(r.gore)
                .deadBodyScore(r.dead).weaponScore(r.weapon).horrorScore(r.horror)
                .adultContentScore(r.adult).confidenceScore(r.confidence).build();
    }
}
