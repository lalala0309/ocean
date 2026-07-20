package com.chatbot_service.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import com.chatbot_service.client.BookingClient;
import com.chatbot_service.client.ProviderClient;
import com.chatbot_service.client.ServiceClient;
import com.chatbot_service.dto.AiAnalyzeRequestDTO;
import com.chatbot_service.dto.AiAnalyzeResponseDTO;
import com.chatbot_service.dto.AvailableServiceDTO;
import com.chatbot_service.dto.ChatHistoryItemDTO;
import com.chatbot_service.dto.ChatRequestDTO;
import com.chatbot_service.dto.ChatResponseDTO;
import com.common_security.jwt.JwtUser;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatbotService {

    private final AiClientService aiClientService;
    private final OceanToolRouterService toolRouterService;
    private final OceanReplyBuilderService replyBuilderService;
    private final ChatHistoryService chatHistoryService;
    private final ConsultingContextService consultingContextService;


    private final ProviderClient providerClient;
    private final ServiceClient serviceClient;
    private final BookingClient bookingClient;


    private final ObjectMapper objectMapper = new ObjectMapper();

    public ChatResponseDTO handleMessage(
            ChatRequestDTO request,
            Authentication authentication
    ) {
        String sessionId = getOrCreateSessionId(request.getSessionId());

        boolean isAuthenticated = authentication != null
                && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal());

        Long userId = extractUserId(authentication, isAuthenticated);

        chatHistoryService.getOrCreateSession(
                sessionId,
                userId,
                isAuthenticated
        );

        // 1. Nếu frontend gửi action từ card/nút thì xử lý trực tiếp
        if (request.getAction() != null && !request.getAction().isBlank()) {
            return handleAction(
                    sessionId,
                    request,
                    userId,
                    isAuthenticated
            );
        }

        // 2. Nếu là tin nhắn thường thì chạy AI intent như code cũ
        return handleNormalMessage(
                sessionId,
                request,
                userId,
                isAuthenticated
        );
    }

    private ChatResponseDTO handleAction(
            String sessionId,
            ChatRequestDTO request,
            Long userId,
            boolean isAuthenticated
    ) {
        String action = request.getAction();

        chatHistoryService.saveUserMessage(
                sessionId,
                request.getMessage()
        );

        return switch (action) {
            case "SELECT_PROVIDER" -> handleSelectProvider(sessionId, request);
            case "SELECT_PACKAGE" -> handleSelectPackage(sessionId, request);
            case "SEND_LOCATION" -> handleSendLocation(sessionId, request);
            case "SELECT_PAYMENT_METHOD" -> handleSelectPaymentMethod(sessionId, request);
            case "CONFIRM_CREATE_BOOKING" -> handleConfirmCreateBooking(
                    sessionId,
                    request,
                    userId,
                    isAuthenticated
            );
            default -> buildAndSaveResponse(
                    sessionId,
                    "UNKNOWN_ACTION",
                    "Mình chưa xử lý được thao tác này.",
                    "TEXT",
                    null,
                    null,
                    null
            );
        };
    }

    /**
     * Khách chọn nhà cung cấp -> lưu providerId vào draft (server-side),
     * sau đó trả về danh sách gói dịch vụ của nhà cung cấp đó.
     */
    private ChatResponseDTO handleSelectProvider(
            String sessionId,
            ChatRequestDTO request
    ) {
        Long providerId = getLong(request.getPayload(), "providerId");

        chatHistoryService.mergeBookingData(
                sessionId,
                Map.of("providerId", providerId)
        );

        Object packages = serviceClient.getPackagesByProviderId(providerId);

        return buildAndSaveResponse(
                sessionId,
                "SHOW_PROVIDER_PACKAGES",
                "Đây là các gói dịch vụ của cửa hàng. Bạn chọn một gói muốn đặt nhé.",
                "PACKAGE_LIST",
                "SELECT_PACKAGE",
                packages,
                toJson(packages)
        );
    }

    /**
     * Khách chọn gói dịch vụ -> merge vào draft, sau đó hỏi vị trí.
     */
    private ChatResponseDTO handleSelectPackage(
            String sessionId,
            ChatRequestDTO request
    ) {
        Map<String, Object> draft = chatHistoryService.mergeBookingData(
                sessionId,
                request.getPayload()
        );

        return buildAndSaveResponse(
                sessionId,
                "REQUEST_CUSTOMER_LOCATION",
                "Để đặt dịch vụ, mình cần vị trí hiện tại của bạn để cửa hàng biết nơi đến thực hiện dịch vụ.",
                "LOCATION_REQUEST",
                "SEND_LOCATION",
                draft,
                toJson(draft)
        );
    }

    /**
     * Khách gửi vị trí -> merge lat/lng vào draft, sau đó hỏi phương thức thanh toán.
     */
    private ChatResponseDTO handleSendLocation(
            String sessionId,
            ChatRequestDTO request
    ) {
        Map<String, Object> newData = new LinkedHashMap<>();

        if (request.getPayload() != null) {
            newData.putAll(request.getPayload());
        }

        if (request.getLatitude() != null && request.getLongitude() != null) {
            newData.put("latitude", request.getLatitude());
            newData.put("longitude", request.getLongitude());
        }

        Map<String, Object> draft = chatHistoryService.mergeBookingData(
                sessionId,
                newData
        );

        return buildAndSaveResponse(
                sessionId,
                "SELECT_PAYMENT_METHOD",
                "Bạn muốn thanh toán bằng phương thức nào?",
                "PAYMENT_METHOD",
                "SELECT_PAYMENT",
                draft,
                toJson(draft)
        );
    }

    /**
     * Khách chọn phương thức thanh toán -> merge vào draft, sau đó yêu cầu xác nhận.
     */
    private ChatResponseDTO handleSelectPaymentMethod(
            String sessionId,
            ChatRequestDTO request
    ) {
        Map<String, Object> draft = chatHistoryService.mergeBookingData(
                sessionId,
                request.getPayload()
        );

        return buildAndSaveResponse(
                sessionId,
                "CONFIRM_BOOKING_INFO",
                "Bạn kiểm tra lại thông tin trước khi đặt dịch vụ nhé.",
                "BOOKING_CONFIRM",
                "CONFIRM_BOOKING",
                draft,
                toJson(draft)
        );
    }

    /**
     * Khách xác nhận đặt lịch -> validate đủ dữ liệu từ draft đã tích lũy
     * ở server (không tin hoàn toàn payload đơn lẻ của request này),
     * sau đó tạo booking. Model hiện tại là "đặt ngay" nên scheduledTime
     * luôn lấy thời điểm xác nhận, không có bước chọn giờ riêng.
     */
    private ChatResponseDTO handleConfirmCreateBooking(
            String sessionId,
            ChatRequestDTO request,
            Long userId,
            boolean isAuthenticated
    ) {
        if (!isAuthenticated || userId == null) {
            return buildAndSaveResponse(
                    sessionId,
                    "LOGIN_REQUIRED",
                    "Bạn cần đăng nhập để đặt dịch vụ.",
                    "TEXT",
                    null,
                    null,
                    null
            );
        }

       Map<String, Object> draft = chatHistoryService.mergeBookingData(
                sessionId,
                request.getPayload()
        );

        List<String> missingFields = new ArrayList<>();

        if (draft.get("providerId") == null) missingFields.add("providerId");
        if (draft.get("packageId") == null) missingFields.add("packageId");
        if (draft.get("latitude") == null) missingFields.add("latitude");
        if (draft.get("longitude") == null) missingFields.add("longitude");
        if (draft.get("paymentMethod") == null) missingFields.add("paymentMethod");

        if (!missingFields.isEmpty()) {
            return buildAndSaveResponse(
                    sessionId,
                    "BOOKING_DATA_MISSING",
                    "Thông tin đặt lịch chưa đầy đủ (" + String.join(", ", missingFields)
                            + "). Bạn vui lòng thực hiện lại các bước trước đó nhé.",
                    "TEXT",
                    null,
                    null,
                    null
            );
        }

        Map<String, Object> bookingBody = new LinkedHashMap<>(draft);
        bookingBody.put("customerId", userId);

        // Booking-service yêu cầu scheduledTime NOT NULL và không tự set,
        // chatbot-service không được sửa booking-service nên phải gửi kèm.
        // Model là "đặt ngay" nên luôn lấy thời điểm xác nhận hiện tại.
        bookingBody.put("scheduledTime", LocalDateTime.now().toString());

        Object bookingResult = bookingClient.createBooking(bookingBody);

        // Đặt lịch xong thì xóa draft, tránh lần đặt tiếp theo dính data cũ.
        chatHistoryService.clearBookingData(
                sessionId
        );

        String reply = "Bạn đã gửi yêu cầu đặt dịch vụ thành công.\n\n"
                + "Trạng thái: Đang chờ cửa hàng xác nhận.\n"
                + "Thanh toán: Chưa thanh toán.\n\n"
                + "Khi cửa hàng xác nhận, bạn có thể theo dõi trạng thái đơn trong chatbot.";

        return buildAndSaveResponse(
                sessionId,
                "CREATE_BOOKING_SUCCESS",
                reply,
                "BOOKING_CARD",
                "BOOKING_CREATED",
                bookingResult,
                toJson(bookingResult)
        );
    }

    private ChatResponseDTO handleNormalMessage(
        String sessionId,
        ChatRequestDTO request,
        Long userId,
        boolean isAuthenticated
        ) {
        String currentIntent = null;

        var currentSession =
                chatHistoryService.getSession(sessionId);

        if (currentSession != null) {
                currentIntent =
                        currentSession.getCurrentIntent();
        }

        /*
        * Lấy history trước khi lưu message mới.
        * Tránh message hiện tại bị gửi lặp:
        * - một lần trong field message
        * - một lần trong history
        */
        List<ChatHistoryItemDTO> history =
                chatHistoryService.getRecentHistory(
                        sessionId,
                        8
                );

        Map<String, Object> consultingContext =
                getConsultingContext(sessionId);

        List<AvailableServiceDTO> availableServices;

        try {
                availableServices =
                        serviceClient.getAvailableServices();

                if (availableServices == null) {
                        availableServices = List.of();
                }
                log.debug(
                        "Đã lấy {} dịch vụ active để gửi sang AI",
                        availableServices.size()
                );

        } catch (Exception e) {
                log.error(
                        "Không lấy được danh sách dịch vụ",
                        e
                );

                availableServices = List.of();
        }

        /*
        * Vẫn lưu message trước khi gọi AI để không mất lịch sử
        * nếu AI timeout.
        */
        chatHistoryService.saveUserMessage(
                sessionId,
                request.getMessage()
        );

        AiAnalyzeRequestDTO aiRequest =
                AiAnalyzeRequestDTO.builder()
                        .message(request.getMessage())
                        .history(history)
                        .currentIntent(currentIntent)
                        .consultingContext(
                                consultingContext
                        )
                        .availableServices(
                                availableServices
                        )
                        .build();

        AiAnalyzeResponseDTO aiResult =
                aiClientService.analyzeMessage(
                        aiRequest
                );

        if (aiResult == null) {
                aiResult =
                        AiAnalyzeResponseDTO.builder()
                                .intent("UNKNOWN")
                                .args(
                                        new LinkedHashMap<>()
                                )
                                .confidence(0.0)
                                .needAuth(false)
                                .needClarification(false)
                                .clarificationQuestion(null)
                                .build();
        }

        if (aiResult.getArgs() == null) {
                aiResult.setArgs(
                        new LinkedHashMap<>()
                );
        }

        if (request.getLatitude() != null
                && request.getLongitude() != null) {

                aiResult.getArgs().put(
                        "latitude",
                        request.getLatitude()
                );

                aiResult.getArgs().put(
                        "longitude",
                        request.getLongitude()
                );
        }

        chatHistoryService.updateCurrentIntent(
                sessionId,
                aiResult.getIntent()
        );

        if (Boolean.TRUE.equals(
                aiResult.getNeedClarification()
        )) {
                String clarification =
                        aiResult.getClarificationQuestion();

                if (clarification == null
                        || clarification.isBlank()) {
                clarification =
                        "Bạn có thể nói rõ thêm yêu cầu "
                                + "của mình giúp mình nhé.";
                }

                return buildAndSaveResponse(
                        sessionId,
                        aiResult.getIntent(),
                        clarification,
                        "TEXT",
                        null,
                        null,
                        null
                );
        }

        Object toolResult =
                toolRouterService.execute(
                        sessionId,
                        aiResult.getIntent(),
                        aiResult.getArgs(),
                        request.getMessage(),
                        userId,
                        isAuthenticated
                );

        String finalReply =
                replyBuilderService.buildReply(
                        aiResult.getIntent(),
                        toolResult
                );

        String type =
                resolveResponseType(
                        aiResult.getIntent()
                );

        String step =
                resolveBookingStep(
                        aiResult.getIntent()
                );

        Object responseData =
                sanitizeData(
                        toolResult,
                        finalReply
                );

        return buildAndSaveResponse(
                sessionId,
                aiResult.getIntent(),
                finalReply,
                type,
                step,
                responseData,
                toJson(toolResult)
        );
        }
    /**
     * Loại bỏ data khi nó chỉ là một Map chứa "message"/"answer" trùng
     * với nội dung đã hiển thị trong `reply`, để tránh render 2 lần
     * trên frontend. Những action mà frontend còn cần xử lý riêng
     * (mở bản đồ, gợi ý mở rộng bán kính...) vẫn được giữ nguyên data.
     */
        private Object sanitizeData(
                Object data,
                String reply
        ) {
        if (!(data instanceof Map<?, ?> map)) {
                // List bookings, provider, package giữ nguyên.
                return data;
        }

        Object actionValue = map.get("action");

        String action = actionValue == null
                ? null
                : actionValue.toString();

        /*
        * Các action frontend cần data để render card/nút
        * bắt buộc phải giữ nguyên.
        */
        if (
                "OPEN_TRACKING_MAP".equals(action)
                || "SUGGEST_EXPAND_RADIUS".equals(action)
                || "LOGIN_REQUIRED".equals(action)
                || "CANCEL_NOT_AVAILABLE".equals(action)
                || "SHOW_NAVIGATION_BUTTON".equals(action)
                || "CONSULTING_ASK_MORE".equals(action)

                // Contract tư vấn mới
                || "CONSULTING_SHOW_PACKAGES".equals(action)
                || "CONSULTING_SHOW_PROVIDERS".equals(action)

                // Giữ tương thích session/code cũ trong thời gian chuyển đổi
                || "CONSULTING_SEARCH_SERVICE".equals(action)
                || "CONSULTING_SEARCH_PROVIDER".equals(action)
        ) {
                return data;
        }

        Object message = map.get("message");
        Object answer = map.get("answer");

        boolean duplicateMessage =
                message != null
                && reply != null
                && message.toString().equals(reply);

        boolean duplicateAnswer =
                answer != null
                && reply != null
                && answer.toString().equals(reply);

        /*
        * Chỉ bỏ data nếu nó đơn thuần là nội dung text bị lặp
        * và không có dữ liệu nghiệp vụ nào khác.
        */
        boolean hasBusinessData =
                map.containsKey("items")
                || map.containsKey("bookingId")
                || map.containsKey("serviceId")
                || map.containsKey("serviceName")
                || map.containsKey("filters")
                || map.containsKey("sources")
                || action != null;

        if (
                (duplicateMessage || duplicateAnswer)
                && !hasBusinessData
        ) {
                return null;
        }

        return data;
        }

        private ChatResponseDTO buildAndSaveResponse(
                String sessionId,
                String intent,
                String reply,
                String type,
                String step,
                Object data,
                String rawData
        ) {
        chatHistoryService.saveAssistantMessage(
                sessionId,
                reply,
                intent,
                rawData
        );

        String action = extractResponseAction(
                data
        );

        List<?> items = extractResponseItems(
                data
        );

        return ChatResponseDTO.builder()
                .sessionId(sessionId)
                .intent(intent)

                // Contract mới
                .message(reply)
                .action(action)
                .consultingContext(
                        consultingContextService.getContext(
                                sessionId
                        )
                )
                .items(items)
                .comparison(null)
                .suggestions(List.of())

                // Giữ tương thích frontend cũ
                .reply(reply)
                .data(data)
                .type(type)
                .step(step)
                .build();
        }

        private String extractResponseAction(
                Object data
        ) {
        if (!(data instanceof Map<?, ?> map)) {
                return "CHAT_REPLY";
        }

        Object action =
                map.get("action");

        if (action == null) {
                return "CHAT_REPLY";
        }

        return action.toString();
        }

        private List<?> extractResponseItems(
                Object data
        ) {
        if (data instanceof List<?> list) {
                return list;
        }

        if (data instanceof Map<?, ?> map) {
                Object items =
                        map.get("items");

                if (items instanceof List<?> list) {
                return list;
                }
        }

        return List.of();
        }

    /**
     * Chỉ khớp đúng các intent thật trong VALID_INTENTS bên ai-service (Python),
     * cộng thêm CREATE_BOOKING_SUCCESS là intent nội bộ do action flow tự đặt
     * (không đi qua AI, không nằm trong VALID_INTENTS).
     */
    private String resolveResponseType(String intent) {
        if (intent == null) {
            return "TEXT";
        }

        return switch (intent) {
            case "SEARCH_PROVIDERS" -> "PROVIDER_LIST";

            case "SEARCH_SERVICES" -> "PACKAGE_LIST";

            case "CREATE_BOOKING_SUCCESS" -> "BOOKING_CARD";

            case "GET_MY_BOOKINGS" -> "BOOKING_LIST";

            case "GET_BOOKING_STATUS" -> "BOOKING_STATUS_CARD";

            case "GET_BOOKING_DETAIL" -> "BOOKING_DETAIL_CARD";

            case "TRACK_BOOKING_MAP" -> "MAP_PROVIDER_CARD";

            case "GET_FAVORITES" -> "FAVORITE_LIST";

            case "SERVICE_CONSULTING" -> "CONSULTING";

            default -> "TEXT";
        };
    }

    private String resolveBookingStep(String intent) {
        if (intent == null) {
            return null;
        }

        return switch (intent) {
            case "SEARCH_PROVIDERS" -> "SELECT_PROVIDER";

            case "SEARCH_SERVICES" -> "SELECT_PACKAGE";

            default -> null;
        };
    }

    private String getOrCreateSessionId(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) {
            return UUID.randomUUID().toString();
        }

        return sessionId;
    }

    private Long extractUserId(Authentication authentication, boolean isAuthenticated) {
        if (!isAuthenticated || authentication == null) {
            return null;
        }

        Object principal = authentication.getPrincipal();

        if (principal instanceof JwtUser jwtUser) {
            return jwtUser.authId();
        }

        try {
            return Long.parseLong(authentication.getName());
        } catch (Exception e) {
            return null;
        }
    }

    private Long getLong(Map<String, Object> payload, String key) {
        if (payload == null || !payload.containsKey(key)) {
            throw new RuntimeException("Thiếu dữ liệu: " + key);
        }

        Object value = payload.get(key);

        if (value instanceof Number number) {
            return number.longValue();
        }

        return Long.parseLong(value.toString());
    }

    private String toJson(Object data) {
        try {
            return objectMapper.writeValueAsString(data);
        } catch (Exception e) {
            return null;
        }
    }

        private Map<String, Object> getConsultingContext(
                String sessionId
        ) {
        return consultingContextService.getContextAsMap(
                sessionId
        );
        }
}