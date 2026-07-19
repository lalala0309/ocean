package com.chatbot_service.service;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import com.chatbot_service.dto.AiAnalyzeRequestDTO;
import com.chatbot_service.dto.AiAnalyzeResponseDTO;
import com.chatbot_service.dto.RagAnswerRequestDTO;
import com.chatbot_service.dto.RagAnswerResponseDTO;
import reactor.util.retry.Retry;

import java.time.Duration;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiClientService {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.ai-service-url}")
    private String aiServiceUrl;

    private static final Duration ANALYZE_TIMEOUT = Duration.ofSeconds(15);
    private static final Duration RAG_TIMEOUT = Duration.ofSeconds(10);

    public AiAnalyzeResponseDTO analyzeMessage(
            AiAnalyzeRequestDTO request
    ) {
        try {
            return webClientBuilder.build()
                    .post()
                    .uri(aiServiceUrl + "/ai/analyze")
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(AiAnalyzeResponseDTO.class)
                    .timeout(Duration.ofSeconds(30))
                    .retryWhen(
                            Retry.backoff(
                                            1,
                                            Duration.ofMillis(500)
                                    )
                                    .filter(this::isTransientAiError)
                    )
                    .block();

        } catch (Exception e) {
            log.error(
                    "Gọi ai-service /ai/analyze thất bại",
                    e
            );

            return AiAnalyzeResponseDTO.builder()
                    .intent("AI_UNAVAILABLE")
                    .args(new LinkedHashMap<>())
                    .confidence(0.0)
                    .needAuth(false)
                    .needClarification(false)
                    .clarificationQuestion(null)
                    .build();
        }
    }

    private boolean isTransientAiError(Throwable error) {
        return error instanceof java.util.concurrent.TimeoutException
                || error instanceof java.net.ConnectException
                || error instanceof org.springframework.web.reactive.function.client.WebClientRequestException;
    }

    public RagAnswerResponseDTO answerFromRag(String question) {
        RagAnswerRequestDTO request = RagAnswerRequestDTO.builder()
                .question(question)
                .build();

        try {
            return webClientBuilder.build()
                    .post()
                    .uri(aiServiceUrl + "/ai/rag/answer")
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(RagAnswerResponseDTO.class)
                    .timeout(RAG_TIMEOUT)
                    .block();
        } catch (Exception e) {
            log.error("Gọi ai-service /ai/rag/answer thất bại: {}", e.getMessage());
            return RagAnswerResponseDTO.builder()
                    .answer("Hiện tại mình chưa lấy được thông tin này, bạn vui lòng thử lại sau ít phút nhé.")
                    .sources(List.of())
                    .build();
        }
    }

    private AiAnalyzeResponseDTO buildFallbackAnalyzeResponse() {
        return AiAnalyzeResponseDTO.builder()
                .intent("UNKNOWN")
                .args(new LinkedHashMap<>())
                .confidence(0.0)
                .needAuth(false)
                .needClarification(true)
                .clarificationQuestion(
                        "Hệ thống đang xử lý chậm hơn bình thường, bạn vui lòng thử lại giúp mình nhé."
                )
                .build();
    }
}