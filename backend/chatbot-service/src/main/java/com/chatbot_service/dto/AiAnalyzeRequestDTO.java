package com.chatbot_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiAnalyzeRequestDTO {

    private String message;

    @Builder.Default
    private List<ChatHistoryItemDTO> history = List.of();

    private String currentIntent;

    /**
     * Context tư vấn đã lưu trong chat_sessions.draft_data.consulting.
     */
    @Builder.Default
    private Map<String, Object> consultingContext =
            new LinkedHashMap<>();

    /**
     * Danh sách service active lấy trực tiếp từ service-service.
     *
     * Frontend không gửi field này.
     * Chatbot-service tự lấy từ database thông qua service-service.
     */
    @Builder.Default
    private List<AvailableServiceDTO> availableServices =
            List.of();

        /**
         * Các package thật được chatbot-service lấy từ service-service.
         *
         * AI chỉ được đề xuất packageId nằm trong danh sách này.
         * Frontend không được tự gửi field này.
         */
        @Builder.Default
        private List<CandidatePackageDTO> candidatePackages =
                List.of();
}