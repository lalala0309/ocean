package com.chatbot_service.service;

import com.chatbot_service.dto.AiAnalyzeRequestDTO;
import com.chatbot_service.dto.AiAnalyzeResponseDTO;
import com.chatbot_service.dto.RagAnswerRequestDTO;
import com.chatbot_service.dto.RagAnswerResponseDTO;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
@RequiredArgsConstructor
public class AiClientService {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.ai-service-url}")
    private String aiServiceUrl;

    public AiAnalyzeResponseDTO analyzeMessage(AiAnalyzeRequestDTO request) {
        return webClientBuilder.build()
                .post()
                .uri(aiServiceUrl + "/ai/analyze")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(AiAnalyzeResponseDTO.class)
                .block();
    }

    public RagAnswerResponseDTO answerFromRag(String question) {
        RagAnswerRequestDTO request = RagAnswerRequestDTO.builder()
                .question(question)
                .build();

        return webClientBuilder.build()
                .post()
                .uri(aiServiceUrl + "/ai/rag/answer")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(RagAnswerResponseDTO.class)
                .block();
    }
}