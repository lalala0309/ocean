package com.chatbot_service.service;

import java.net.ConnectException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.concurrent.TimeoutException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import com.chatbot_service.dto.AiAnalyzeRequestDTO;
import com.chatbot_service.dto.AiAnalyzeResponseDTO;
import com.chatbot_service.dto.RagAnswerRequestDTO;
import com.chatbot_service.dto.RagAnswerResponseDTO;

import lombok.extern.slf4j.Slf4j;
import reactor.util.retry.Retry;

@Slf4j
@Service
public class AiClientService {

    private static final Duration ANALYZE_TIMEOUT =
            Duration.ofSeconds(30);

    private static final Duration RAG_TIMEOUT =
            Duration.ofSeconds(20);

    private static final Duration RETRY_DELAY =
            Duration.ofMillis(500);

    private final WebClient webClient;

    public AiClientService(
            WebClient.Builder webClientBuilder,
            @Value("${services.ai-service-url}")
            String aiServiceUrl
    ) {
        this.webClient = webClientBuilder
                .baseUrl(normalizeBaseUrl(aiServiceUrl))
                .build();
    }

    /**
     * Gửi message, lịch sử hội thoại, consulting context
     * và catalog dịch vụ sang AI để phân tích intent.
     */
    public AiAnalyzeResponseDTO analyzeMessage(
            AiAnalyzeRequestDTO request
    ) {
        if (request == null) {
            log.warn(
                    "Không gọi AI analyze vì request đang null"
            );

            return buildFallbackAnalyzeResponse();
        }

        try {
            AiAnalyzeResponseDTO response =
                    webClient
                            .post()
                            .uri("/ai/analyze")
                            .bodyValue(request)
                            .retrieve()
                            .onStatus(
                                    HttpStatusCode::is4xxClientError,
                                    clientResponse ->
                                            clientResponse
                                                    .createException()
                            )
                            .onStatus(
                                    HttpStatusCode::is5xxServerError,
                                    clientResponse ->
                                            clientResponse
                                                    .createException()
                            )
                            .bodyToMono(
                                    AiAnalyzeResponseDTO.class
                            )
                            .timeout(ANALYZE_TIMEOUT)
                            .retryWhen(
                                    Retry.backoff(
                                                    1,
                                                    RETRY_DELAY
                                            )
                                            .filter(
                                                    this::isTransientAiError
                                            )
                                            .doBeforeRetry(
                                                    retrySignal ->
                                                            log.warn(
                                                                    "Thử gọi lại /ai/analyze, lần {}, nguyên nhân: {}",
                                                                    retrySignal
                                                                            .totalRetries()
                                                                            + 1,
                                                                    getErrorMessage(
                                                                            retrySignal.failure()
                                                                    )
                                                            )
                                            )
                            )
                            .block();

            return normalizeAnalyzeResponse(response);

        } catch (Exception exception) {
            log.error(
                    "Gọi ai-service /ai/analyze thất bại: {}",
                    getErrorMessage(exception)
            );

            return buildFallbackAnalyzeResponse();
        }
    }

    /**
     * Hỏi đáp dựa trên tài liệu RAG.
     */
    public RagAnswerResponseDTO answerFromRag(
            String question
    ) {
        if (question == null || question.isBlank()) {
            return RagAnswerResponseDTO.builder()
                    .answer(
                            "Bạn vui lòng nhập nội dung cần hỏi."
                    )
                    .sources(List.of())
                    .build();
        }

        RagAnswerRequestDTO request =
                RagAnswerRequestDTO.builder()
                        .question(question.trim())
                        .build();

        try {
            RagAnswerResponseDTO response =
                    webClient
                            .post()
                            .uri("/ai/rag/answer")
                            .bodyValue(request)
                            .retrieve()
                            .onStatus(
                                    HttpStatusCode::is4xxClientError,
                                    clientResponse ->
                                            clientResponse
                                                    .createException()
                            )
                            .onStatus(
                                    HttpStatusCode::is5xxServerError,
                                    clientResponse ->
                                            clientResponse
                                                    .createException()
                            )
                            .bodyToMono(
                                    RagAnswerResponseDTO.class
                            )
                            .timeout(RAG_TIMEOUT)
                            .retryWhen(
                                    Retry.backoff(
                                                    1,
                                                    RETRY_DELAY
                                            )
                                            .filter(
                                                    this::isTransientAiError
                                            )
                                            .doBeforeRetry(
                                                    retrySignal ->
                                                            log.warn(
                                                                    "Thử gọi lại /ai/rag/answer, lần {}, nguyên nhân: {}",
                                                                    retrySignal
                                                                            .totalRetries()
                                                                            + 1,
                                                                    getErrorMessage(
                                                                            retrySignal.failure()
                                                                    )
                                                            )
                                            )
                            )
                            .block();

            return normalizeRagResponse(response);

        } catch (Exception exception) {
            log.error(
                    "Gọi ai-service /ai/rag/answer thất bại: {}",
                    getErrorMessage(exception)
            );

            return buildFallbackRagResponse();
        }
    }

    /**
     * Chỉ retry các lỗi có khả năng tạm thời:
     * - timeout;
     * - không kết nối được;
     * - lỗi mạng;
     * - HTTP 5xx.
     *
     * Không retry lỗi HTTP 4xx vì thường là request sai.
     */
    private boolean isTransientAiError(
            Throwable error
    ) {
        Throwable rootError =
                unwrapError(error);

        if (rootError instanceof TimeoutException) {
            return true;
        }

        if (rootError instanceof ConnectException) {
            return true;
        }

        if (rootError instanceof WebClientRequestException) {
            return true;
        }

        if (
                rootError
                        instanceof WebClientResponseException responseException
        ) {
            return responseException
                    .getStatusCode()
                    .is5xxServerError();
        }

        return false;
    }

    /**
     * Chuẩn hóa response để ChatbotService không phải kiểm tra
     * null ở quá nhiều vị trí.
     */
    private AiAnalyzeResponseDTO normalizeAnalyzeResponse(
            AiAnalyzeResponseDTO response
    ) {
        if (response == null) {
            return buildFallbackAnalyzeResponse();
        }

        if (
                response.getIntent() == null
                || response.getIntent().isBlank()
        ) {
            response.setIntent("UNKNOWN");
        }

        if (response.getArgs() == null) {
            response.setArgs(
                    new LinkedHashMap<>()
            );
        }

        if (response.getConfidence() == null) {
            response.setConfidence(0.0);
        }

        if (response.getNeedAuth() == null) {
            response.setNeedAuth(false);
        }

        if (response.getNeedClarification() == null) {
            response.setNeedClarification(false);
        }

        return response;
    }

    private RagAnswerResponseDTO normalizeRagResponse(
            RagAnswerResponseDTO response
    ) {
        if (response == null) {
            return buildFallbackRagResponse();
        }

        if (
                response.getAnswer() == null
                || response.getAnswer().isBlank()
        ) {
            response.setAnswer(
                    "Mình chưa tìm thấy thông tin phù hợp trong tài liệu hiện có."
            );
        }

        if (response.getSources() == null) {
            response.setSources(List.of());
        }

        return response;
    }

    /**
     * Fallback phải dùng intent hợp lệ mà Java có thể xử lý.
     *
     * Không dùng AI_UNAVAILABLE vì intent này có thể bị gửi tiếp
     * vào OceanToolRouterService và trở thành intent không hỗ trợ.
     */
    private AiAnalyzeResponseDTO buildFallbackAnalyzeResponse() {
        return AiAnalyzeResponseDTO.builder()
                .intent("UNKNOWN")
                .args(new LinkedHashMap<>())
                .confidence(0.0)
                .needAuth(false)
                .needClarification(true)
                .clarificationQuestion(
                        "Hệ thống đang xử lý chậm hơn bình thường. "
                                + "Bạn vui lòng gửi lại yêu cầu giúp mình nhé."
                )
                .build();
    }

    private RagAnswerResponseDTO buildFallbackRagResponse() {
        return RagAnswerResponseDTO.builder()
                .answer(
                        "Hiện tại mình chưa lấy được thông tin từ tài liệu. "
                                + "Bạn vui lòng thử lại sau ít phút nhé."
                )
                .sources(List.of())
                .build();
    }

    private Throwable unwrapError(
            Throwable error
    ) {
        Throwable current = error;

        while (
                current.getCause() != null
                && current.getCause() != current
        ) {
            current = current.getCause();
        }

        return current;
    }

    private String getErrorMessage(
            Throwable error
    ) {
        if (error == null) {
            return "Không xác định";
        }

        Throwable rootError =
                unwrapError(error);

        String message =
                rootError.getMessage();

        if (message == null || message.isBlank()) {
            return rootError
                    .getClass()
                    .getSimpleName();
        }

        return rootError
                .getClass()
                .getSimpleName()
                + ": "
                + message;
    }

    private static String normalizeBaseUrl(
            String baseUrl
    ) {
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalArgumentException(
                    "services.ai-service-url không được để trống"
            );
        }

        String normalized =
                baseUrl.trim();

        while (normalized.endsWith("/")) {
            normalized =
                    normalized.substring(
                            0,
                            normalized.length() - 1
                    );
        }

        return normalized;
    }
}