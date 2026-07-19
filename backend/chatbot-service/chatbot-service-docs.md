Phát triển `chatbot-service` cho dự án Ocean bằng Spring Boot 3.5.0, Java 21, Spring Cloud, Spring Data JPA, Spring Security và MySQL 8.

 Xây dưng`ai-chatbot-service` bằng Python, FastAPI, Gemini, RAG, Embedding và FAISS.

Bây giờ xây dựng hoàn chỉnh `chatbot-service` để:

* Tiếp nhận tin nhắn từ frontend.
* Xác thực người dùng bằng JWT.
* Quản lý cuộc hội thoại.
* Lưu lịch sử tin nhắn.
* Lấy lịch sử gần nhất làm context.
* Gọi `ai-chatbot-service`.
* Nhận câu trả lời, intent và nguồn chính sách.
* Lưu phản hồi AI vào database.
* Trả kết quả cho frontend.
* Cho phép người dùng xem, đổi tên, phân trang và xóa lịch sử hội thoại.
* Xử lý được lỗi khi AI Service không hoạt động.
* Không để frontend gọi trực tiếp `ai-chatbot-service`.


# 1. Kiến trúc hiện tại

Cấu trúc hiện tại của `chatbot-service`:

```text
chatbot-service/
└── src/
    └── main/
        ├── java/
        │   └── com/chatbot_service/
        │       ├── controller/
        │       │   └── ChatbotController.java
        │       │
        │       ├── service/
        │       │   ├── ChatbotService.java
        │       │   ├── ChatHistoryService.java
        │       │   ├── AiClientService.java
        │       │   ├── OceanToolRouterService.java
        │       │   └── OceanReplyBuilderService.java
        │       │
        │       ├── client/
        │       │   ├── AiServiceClient.java
        │       │   ├── RagClient.java
        │       │   └── ExternalToolClient.java
        │       │
        │       ├── dto/
        │       │   ├── ChatRequestDTO.java
        │       │   ├── ChatResponseDTO.java
        │       │   ├── AiAnalyzeRequestDTO.java
        │       │   ├── AiAnalyzeResponseDTO.java
        │       │   ├── RagAnswerRequestDTO.java
        │       │   ├── RagAnswerResponseDTO.java
        │       │   ├── RagSourceDTO.java
        │       │   └── ChatHistoryItemDTO.java
        │       │
        │       ├── entity/
        │       │   ├── ChatSession.java
        │       │   └── ChatMessage.java
        │       │
        │       ├── repository/
        │       │   ├── ChatSessionRepository.java
        │       │   └── ChatMessageRepository.java
        │       │
        │       └── security/
        │           └── SecurityConfig.java
        │
        └── resources/
            └── application.yaml
```

Luồng hiện tại:

```text
Frontend
    ↓
ChatbotController
    ↓
ChatbotService
    ↓
ChatHistoryService
    ↓
AiClientService
    ↓
OceanToolRouterService
    ↓
OceanReplyBuilderService
    ↓
Lưu phản hồi
    ↓
Trả về frontend
```

# 2. Kiến trúc cần chốt lại

Phân chia trách nhiệm theo hướng:

```text
Frontend
    ↓
API Gateway
    ↓
chatbot-service
    ├── Xác thực JWT
    ├── Quản lý conversation
    ├── Lưu message
    ├── Kiểm tra quyền truy cập
    ├── Lấy lịch sử hội thoại
    ├── Gọi ai-chatbot-service
    ├── Lưu câu trả lời AI
    └── Trả response cho frontend
            ↓
    ai-chatbot-service
        ├── Intent Analyzer
        ├── RAG
        ├── FAISS
        ├── Gemini
        ├── Policy retrieval
        └── Sinh câu trả lời
```

Nguyên tắc:

```text
chatbot-service = chủ sở hữu dữ liệu hội thoại

ai-chatbot-service = bộ máy xử lý AI
```

Không để cả hai service cùng lưu lịch sử chat.

Không để frontend gọi trực tiếp `ai-chatbot-service`.

# 3. Điều chỉnh trách nhiệm các service hiện tại

Hãy phân tích và điều chỉnh các class hiện tại.

## `ChatbotService`

Là service điều phối chính:

```text
Nhận request
    ↓
Xác định người dùng
    ↓
Kiểm tra hoặc tạo conversation
    ↓
Lưu USER message
    ↓
Tạo ASSISTANT message trạng thái PENDING
    ↓
Lấy lịch sử gần nhất
    ↓
Gọi ai-chatbot-service
    ↓
Cập nhật ASSISTANT message thành COMPLETED
    ↓
Lưu sources
    ↓
Cập nhật conversation
    ↓
Trả response
```

## `ChatHistoryService`

Chỉ phụ trách:

* Tạo conversation.
* Lấy conversation.
* Kiểm tra conversation thuộc người dùng.
* Lưu message.
* Phân trang message.
* Cập nhật hoạt động gần nhất.
* Đổi tên conversation.
* Soft delete conversation.
* Lấy lịch sử gần nhất làm context.

## `AiClientService`

Chỉ phụ trách:

* Tạo request gửi sang `ai-chatbot-service`.
* Gọi internal API.
* Xử lý timeout.
* Xử lý lỗi kết nối.
* Parse response.
* Không lưu database.

## `OceanToolRouterService`

Hãy phân tích xem class này còn cần thiết hay không.

Nếu `ai-chatbot-service` đã chịu trách nhiệm:

* Intent.
* RAG.
* Policy.
* Gemini.
* Sinh câu trả lời cuối cùng.

thì không nên để `chatbot-service` tiếp tục gọi riêng `RagClient`.

Có thể giữ `OceanToolRouterService` chỉ cho các nghiệp vụ mà Java service phải gọi trực tiếp, chẳng hạn:

* Booking Service.
* Payment Service.
* Provider Service.
* Service Service.
* Recommendation Service.

Tuy nhiên, cần lựa chọn một trong hai kiến trúc rõ ràng:

### Phương án A: AI Service trả câu trả lời hoàn chỉnh

```text
chatbot-service
    ↓
ai-chatbot-service
    ↓
answer + sources
```

Đây là phương án ưu tiên cho giai đoạn hiện tại.

### Phương án B: AI chỉ phân tích intent

```text
chatbot-service
    ↓
AI phân tích intent
    ↓
chatbot-service gọi business tools
    ↓
AI tạo câu trả lời cuối
```

Phương án này phức tạp hơn.

Hãy ưu tiên phương án A trước, nhưng thiết kế code đủ linh hoạt để mở rộng sang phương án B sau này.

## `OceanReplyBuilderService`

Nếu AI Service đã trả `answer` hoàn chỉnh, class này chỉ nên:

* Chuẩn hóa response cho frontend.
* Chuyển nguồn AI sang DTO Java.
* Bổ sung `conversationId`.
* Bổ sung `messageId`.
* Bổ sung timestamp.
* Không tự thay đổi nội dung câu trả lời AI.

# 4. Luồng xử lý hoàn chỉnh

Khi frontend gửi tin nhắn:

```text
POST /api/chatbot/conversations/{conversationId}/messages
Authorization: Bearer <JWT>
```

Request:

```json
{
  "content": "Khi nhân viên đã đến nơi thì tôi có được hủy đơn không?"
}
```

Luồng:

```text
1. API Gateway xác thực và chuyển request.
2. chatbot-service đọc JWT.
3. Lấy authId và role.
4. Kiểm tra conversation tồn tại.
5. Kiểm tra conversation thuộc authId hiện tại.
6. Lưu một message có role USER.
7. Tạo message ASSISTANT trạng thái PENDING.
8. Lấy 10–20 message gần nhất.
9. Lấy summary nếu conversation dài.
10. Gửi request sang ai-chatbot-service.
11. AI phân tích intent.
12. AI tìm chính sách bằng RAG nếu cần.
13. AI trả answer, intent, confidence và sources.
14. chatbot-service cập nhật ASSISTANT message.
15. Lưu sources vào bảng riêng.
16. Cập nhật lastMessageAt.
17. Trả response cho frontend.
```

# 5. Thiết kế lại database

 không lưu một câu hỏi và một câu trả lời trong cùng một dòng như:

```text
user_message
bot_response
```

Hãy chuyển sang mô hình một message cho một dòng.

## 5.1. Bảng `chat_conversations`

Các trường:

```text
conversation_id
user_id
title
status
summary
summary_message_count
is_authenticated
created_at
updated_at
last_message_at
deleted_at
lock_version
```

Trạng thái:

```text
ACTIVE
ARCHIVED
DELETED
```

Yêu cầu:

* Một người dùng có nhiều conversation.
* Conversation phải thuộc đúng user.
* Có soft delete.
* Có optimistic locking.
* Có index theo `user_id`, `status` và `last_message_at`.
* Không dùng foreign key xuyên database sang `auth-service` nếu mỗi microservice dùng database riêng.

## 5.2. Bảng `chat_messages`

Các trường:

```text
message_id
conversation_id
role
content
status
intent
intent_confidence
entities
metadata
reply_to_message_id
client_request_id
ai_request_id
error_code
error_message
created_at
completed_at
```

Role:

```text
USER
ASSISTANT
SYSTEM
TOOL
```

Status:

```text
PENDING
COMPLETED
FAILED
CANCELLED
```

Yêu cầu:

* `content` là `LONGTEXT`.
* `entities` và `metadata` dùng JSON.
* `client_request_id` dùng chống gửi trùng.
* Một assistant message có thể tham chiếu user message bằng `reply_to_message_id`.
* Có index theo conversation và thời gian.
* Có unique constraint hợp lý cho idempotency.

## 5.3. Bảng `chat_message_sources`

Các trường:

```text
source_id
message_id
source_type
policy_id
policy_code
policy_title
policy_version
chunk_id
source_name
source_url
similarity_score
metadata
created_at
```

`source_type` có thể gồm:

```text
POLICY
RAG_DOCUMENT
BOOKING_SERVICE
PAYMENT_SERVICE
PROVIDER_SERVICE
SERVICE_SERVICE
OTHER
```

Mục đích:

* Lưu nguồn được AI sử dụng.
* Cho phép xem lại câu trả lời cũ đã dựa trên chính sách phiên bản nào.
* Không bị thay đổi khi chính sách mới được publish.

## 5.4. Bảng `chat_ai_requests`

Có thể bổ sung để theo dõi việc gọi AI:

```text
ai_request_id
conversation_id
user_message_id
assistant_message_id
request_status
ai_service
model_name
request_started_at
request_completed_at
processing_time_ms
http_status
retry_count
error_code
error_message
created_at
```

Hãy phân tích xem bảng này có cần cho giai đoạn đồ án hay có thể hoãn.

Hãy cung cấp SQL MySQL 8 hoàn chỉnh gồm:

* Primary key.
* Foreign key nội bộ.
* Unique constraint.
* Index.
* Kiểu dữ liệu.
* `ON DELETE`.
* Dữ liệu mẫu.

# 6. Cấu trúc package đề xuất

Hãy tổ chức lại thành:

```text
com.chatbot_service/
├── controller/
│   ├── ChatConversationController.java
│   └── ChatMessageController.java
│
├── service/
│   ├── ChatbotOrchestrationService.java
│   ├── ChatConversationService.java
│   ├── ChatMessageService.java
│   ├── ChatContextService.java
│   ├── AiClientService.java
│   └── ChatResponseMapper.java
│
├── client/
│   └── AiChatbotClient.java
│
├── config/
│   ├── WebClientConfig.java
│   ├── SecurityConfig.java
│   └── JacksonConfig.java
│
├── security/
│   ├── JwtAuthenticationFilter.java
│   ├── JwtService.java
│   ├── CurrentUser.java
│   └── CurrentUserProvider.java
│
├── entity/
│   ├── ChatConversation.java
│   ├── ChatMessage.java
│   └── ChatMessageSource.java
│
├── enums/
│   ├── ConversationStatus.java
│   ├── ChatMessageRole.java
│   ├── ChatMessageStatus.java
│   └── ChatSourceType.java
│
├── repository/
│   ├── ChatConversationRepository.java
│   ├── ChatMessageRepository.java
│   └── ChatMessageSourceRepository.java
│
├── dto/
│   ├── request/
│   ├── response/
│   └── ai/
│
├── exception/
│   ├── GlobalExceptionHandler.java
│   ├── ConversationNotFoundException.java
│   ├── ConversationAccessDeniedException.java
│   ├── AiServiceUnavailableException.java
│   └── DuplicateMessageException.java
│
└── mapper/
    ├── ChatConversationMapper.java
    └── ChatMessageMapper.java
```

Hãy giải thích trách nhiệm từng package và từng class.

# 7. Entity và enum

Tạo đầy đủ entity:

```text
ChatConversation
ChatMessage
ChatMessageSource
```

Yêu cầu:

* Java 21.
* Jakarta Persistence.
* Lombok.
* `LocalDateTime`.
* UUID hoặc BIGINT, hãy phân tích lựa chọn.
* Quan hệ JPA hợp lý.
* Tránh `@Data` trực tiếp trên entity nếu gây vòng lặp.
* Không serialize entity trực tiếp ra API.
* Có `@Version` cho optimistic locking.
* Có callback `@PrePersist` và `@PreUpdate` nếu phù hợp.
* Không dùng cascade xóa ngoài ý muốn.

Cung cấp code đầy đủ, không lược bỏ import.

# 8. DTO request và response

Tạo các DTO sau.

## Conversation

```text
CreateConversationRequest
UpdateConversationTitleRequest
ConversationResponse
ConversationListResponse
```

## Message

```text
SendMessageRequest
SendMessageResponse
MessageResponse
MessageListResponse
RetryMessageRequest
```

## AI internal DTO

```text
AiChatRequest
AiChatResponse
AiChatHistoryItem
AiChatUserContext
AiChatSource
AiChatError
```

`SendMessageRequest`:

```json
{
  "content": "Tôi có được hủy đơn không?",
  "clientRequestId": "42cf2c49-83d3-4a44-b591-c6b3c39fd5ee",
  "context": {
    "currentPage": "booking-detail",
    "bookingId": 36
  }
}
```

`SendMessageResponse`:

```json
{
  "conversationId": "uuid",
  "userMessage": {
    "messageId": "uuid",
    "role": "USER",
    "content": "Tôi có được hủy đơn không?",
    "status": "COMPLETED",
    "createdAt": "2026-07-17T22:30:00"
  },
  "assistantMessage": {
    "messageId": "uuid",
    "role": "ASSISTANT",
    "content": "Bạn có thể hủy đơn khi...",
    "status": "COMPLETED",
    "intent": "POLICY_QUESTION",
    "sources": [],
    "createdAt": "2026-07-17T22:30:02"
  }
}
```

Validation:

* Nội dung không rỗng.
* Giới hạn chiều dài tin nhắn.
* `clientRequestId` phải đúng UUID.
* `context` phải giới hạn kích thước.
* Không cho frontend truyền `userId`.
* Không cho frontend truyền role.
* Không tin conversation owner từ request.

# 9. API dành cho frontend

Thiết kế các endpoint:

```text
POST   /api/chatbot/conversations
GET    /api/chatbot/conversations
GET    /api/chatbot/conversations/{conversationId}
PATCH  /api/chatbot/conversations/{conversationId}/title
DELETE /api/chatbot/conversations/{conversationId}

POST   /api/chatbot/conversations/{conversationId}/messages
GET    /api/chatbot/conversations/{conversationId}/messages

POST   /api/chatbot/messages/{messageId}/retry
```

Có thể bổ sung:

```text
POST /api/chatbot/messages
```

để tự tạo conversation nếu chưa truyền `conversationId`.

Hãy đề xuất API tốt nhất cho frontend Ocean.

Yêu cầu:

* Pagination.
* Sort conversation theo `lastMessageAt DESC`.
* Sort message theo `createdAt ASC`.
* Kiểm tra quyền sở hữu.
* Soft delete.
* HTTP status code chính xác.
* Response JSON mẫu.
* Swagger annotation nếu đang dùng OpenAPI.

# 10. Xác thực JWT

JWT Ocean có các claim:

```text
authId
role
email
```

`chatbot-service` phải:

1. Nhận Bearer token.
2. Xác thực JWT.
3. Lấy `authId`.
4. Lấy `role`.
5. Không lấy userId từ frontend.
6. Gắn người dùng vào conversation.
7. Chỉ cho phép người dùng đọc conversation của chính mình.
8. Có thể cho ADMIN xem theo endpoint riêng trong tương lai.
9. Không gửi JWT người dùng đầy đủ sang AI nếu không cần.

Nếu Ocean đã có `common-security`, hãy ưu tiên tái sử dụng:

```text
SharedJwtService
JwtAuthenticationFilter
```

Hãy cung cấp:

* SecurityConfig.
* JwtService.
* CurrentUser DTO.
* Dependency lấy người dùng hiện tại.
* Cấu hình permit endpoint.
* Cấu hình CORS nếu cần.
* Xử lý 401 và 403.

# 11. Tạo conversation

Khi frontend gọi:

```text
POST /api/chatbot/conversations
```

Luồng:

```text
Lấy authId từ JWT
    ↓
Tạo conversation ACTIVE
    ↓
Sinh title mặc định
    ↓
Lưu database
    ↓
Trả conversation
```

Title mặc định có thể là:

```text
Cuộc trò chuyện mới
```

Sau tin nhắn đầu tiên, có thể đổi tự động bằng:

* Cắt ngắn câu hỏi đầu tiên.
* Hoặc gọi AI tạo title sau này.

Giai đoạn đầu ưu tiên cắt ngắn nội dung câu đầu tiên, không gọi AI riêng để tiết kiệm.

# 12. Gửi tin nhắn

Đây là luồng quan trọng nhất.

Hãy triển khai transaction cẩn thận.

## Bước 1: xác thực conversation

* Conversation tồn tại.
* Chưa bị xóa.
* Thuộc người dùng hiện tại.

## Bước 2: chống gửi trùng

Dùng:

```text
clientRequestId
```

Nếu frontend retry cùng request do mất mạng:

* Không lưu thêm USER message.
* Không gọi AI lần hai nếu request cũ đã thành công.
* Trả kết quả cũ nếu có.

## Bước 3: lưu USER message

```text
role = USER
status = COMPLETED
```

## Bước 4: tạo ASSISTANT placeholder

```text
role = ASSISTANT
status = PENDING
replyToMessageId = userMessageId
```

## Bước 5: commit dữ liệu trước khi gọi AI

Không giữ database transaction mở trong lúc chờ HTTP call sang AI.

Hãy tách:

```text
Transaction A:
    lưu USER
    lưu ASSISTANT PENDING
    commit

Gọi AI ngoài transaction

Transaction B:
    cập nhật ASSISTANT
    lưu sources
    cập nhật conversation
    commit
```

## Bước 6: gọi AI

Lấy:

* Câu hỏi hiện tại.
* Summary.
* Message gần nhất.
* Thông tin user cần thiết.
* Context trang hiện tại.

## Bước 7: cập nhật kết quả

Nếu thành công:

```text
assistant.status = COMPLETED
assistant.content = ai.answer
assistant.intent = ai.intent
assistant.intentConfidence = ai.confidence
assistant.entities = ai.entities
assistant.completedAt = now
```

Nếu thất bại:

```text
assistant.status = FAILED
assistant.errorCode = AI_SERVICE_UNAVAILABLE
assistant.errorMessage = nội dung an toàn
```

Không lưu stack trace vào nội dung người dùng nhìn thấy.

# 13. Request sang ai-chatbot-service

Endpoint nội bộ đề xuất:

```text
POST /internal/ai/chat
```

Request:

```json
{
  "requestId": "uuid",
  "conversationId": "uuid",
  "userMessageId": "uuid",
  "message": "Khi nhân viên đã đến nơi thì tôi có được hủy đơn không?",
  "history": [
    {
      "role": "user",
      "content": "Tôi muốn hỏi về việc hủy đơn."
    },
    {
      "role": "assistant",
      "content": "Bạn muốn hỏi đơn ở trạng thái nào?"
    }
  ],
  "conversationSummary": "Người dùng đang hỏi về chính sách hủy đơn.",
  "user": {
    "authId": 5,
    "role": "CUSTOMER"
  },
  "context": {
    "currentPage": "booking-detail",
    "bookingId": 36
  }
}
```

Response:

```json
{
  "requestId": "uuid",
  "answer": "Khách hàng không thể hủy đơn sau khi nhân viên đã xác nhận đến nơi.",
  "intent": "POLICY_QUESTION",
  "confidence": 0.96,
  "entities": {
    "bookingId": 36,
    "policyCategory": "CANCELLATION"
  },
  "sources": [
    {
      "sourceType": "POLICY",
      "policyId": 5,
      "policyCode": "CANCELLATION_POLICY",
      "title": "Chính sách hủy đơn",
      "version": 3,
      "chunkId": "policy-5-v3-chunk-2",
      "score": 0.918
    }
  ],
  "processingTimeMs": 1240
}
```

# 14. AiChatbotClient

Hãy lựa chọn giữa:

* OpenFeign.
* Spring `WebClient`.
* `RestClient`.

Dự án hiện tại có Spring WebFlux nhưng service có thể vẫn dùng JPA blocking.

Hãy phân tích và chọn cách phù hợp.

Ưu tiên:

```text
WebClient
```

nếu code hiện tại đã dùng WebFlux.

Client phải có:

* Base URL qua cấu hình.
* Connect timeout.
* Read timeout.
* Retry có giới hạn.
* Không retry lỗi 400.
* Có correlation ID.
* Xử lý 401/403 nội bộ.
* Xử lý 429.
* Xử lý 500/503.
* Không block vô thời hạn.
* Không log API key hoặc JWT.
* Parse lỗi an toàn.

Nếu dùng Eureka:

```text
http://AI-CHATBOT-SERVICE
```

Nếu chạy local:

```text
http://localhost:8091
```

Hãy cung cấp code hoàn chỉnh cho:

```text
WebClientConfig
AiChatbotClient
AiClientService
```

# 15. Bảo mật API nội bộ

Không để frontend gọi:

```text
/internal/ai/**
```

Có thể dùng một trong các cách:

* Internal API key.
* Service token.
* JWT service-to-service.
* Chặn route tại API Gateway.
* Chỉ expose trong mạng Docker.

Giai đoạn hiện tại, có thể dùng:

```http
X-Internal-Api-Key: ...
```

Nhưng phải:

* Lưu trong biến môi trường.
* Không hard-code.
* Không log.
* Có thể nâng cấp sang service JWT sau này.

Hãy hướng dẫn cả phía `chatbot-service` gửi key và phía `ai-chatbot-service` kiểm tra key nếu cần.

# 16. Lấy lịch sử làm context

Không gửi toàn bộ lịch sử chat.

Hãy xây dựng `ChatContextService`:

```text
getContextForAi(conversationId)
```

Quy tắc:

* Lấy tối đa 10–20 message gần nhất.
* Chỉ lấy message `COMPLETED`.
* Bỏ message `FAILED`.
* Có thể bỏ message TOOL nếu không cần.
* Giữ đúng thứ tự thời gian.
* Giới hạn tổng số ký tự hoặc token ước tính.
* Không đưa metadata kỹ thuật không cần thiết sang AI.

Ví dụ:

```text
summary
+
10 tin nhắn gần nhất
+
tin nhắn hiện tại
```

Không gửi tin nhắn hiện tại hai lần.

# 17. Tóm tắt hội thoại dài

Bảng conversation có:

```text
summary
summary_message_count
```

Hãy thiết kế cơ chế:

```text
Nếu số message vượt ngưỡng
    ↓
Lấy phần lịch sử cũ chưa tóm tắt
    ↓
Gọi AI tạo summary
    ↓
Lưu summary
    ↓
Tăng summary_message_count
```

Tuy nhiên, giai đoạn đầu có thể chưa tự động summarize.

Có thể triển khai trước:

```text
chỉ lấy 10–20 tin nhắn gần nhất
```

Sau khi chat hoạt động ổn định mới bổ sung summary.

Hãy phân biệt rõ phần bắt buộc và phần mở rộng.

# 18. Lưu nguồn câu trả lời

Khi AI trả `sources`, `chatbot-service` phải lưu vào `chat_message_sources`.

Ví dụ chính sách phiên bản 3 được dùng để trả lời:

```text
assistant_message_id = 1002
policy_code = CANCELLATION_POLICY
policy_version = 3
chunk_id = policy-5-v3-chunk-2
similarity_score = 0.918
```

Sau này Admin sửa thành version 4, câu trả lời cũ vẫn phải hiển thị nguồn version 3.

Không truy vấn lại source mới khi hiển thị lịch sử cũ.

# 19. Lịch sử hội thoại

API:

```text
GET /api/chatbot/conversations
```

Response cần có:

```json
{
  "content": [
    {
      "conversationId": "uuid",
      "title": "Chính sách hủy đơn",
      "lastMessagePreview": "Khách hàng không thể hủy...",
      "lastMessageAt": "2026-07-17T22:30:02",
      "messageCount": 6,
      "status": "ACTIVE"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1
}
```

API:

```text
GET /api/chatbot/conversations/{id}/messages
```

Phải:

* Kiểm tra owner.
* Phân trang.
* Trả source của assistant message.
* Không trả internal error chi tiết.
* Không trả metadata nhạy cảm.

# 20. Retry tin nhắn thất bại

Khi assistant message có trạng thái `FAILED`, frontend có thể gọi:

```text
POST /api/chatbot/messages/{messageId}/retry
```

Luồng:

1. Kiểm tra message là ASSISTANT.
2. Kiểm tra status là FAILED.
3. Kiểm tra conversation thuộc user.
4. Lấy USER message được tham chiếu.
5. Đổi assistant về PENDING hoặc tạo assistant message mới.
6. Gọi AI lại.
7. Cập nhật kết quả.

Hãy đề xuất nên tái sử dụng message cũ hay tạo message mới.

Ưu tiên cách dễ truy vết và tránh trùng dữ liệu.

# 21. Idempotency

Frontend có thể gửi lại request do:

* Mất mạng.
* Timeout.
* Người dùng bấm hai lần.
* React Strict Mode.
* Retry tự động.

Dùng `clientRequestId` để bảo đảm:

```text
Cùng conversation
+
cùng clientRequestId
=
cùng một request
```

Nếu request cũ đang PENDING:

```json
{
  "status": "PROCESSING",
  "assistantMessageId": "uuid"
}
```

Nếu đã COMPLETED:

* Trả lại response cũ.

Nếu FAILED:

* Cho phép frontend gọi retry rõ ràng.

# 22. Xử lý transaction

Hãy hướng dẫn kỹ:

* Transaction nào lưu USER + ASSISTANT PENDING.
* Khi nào commit.
* Không giữ transaction trong lúc gọi HTTP.
* Transaction cập nhật ASSISTANT.
* Xử lý trường hợp lưu response thất bại sau khi AI đã trả lời.
* Có nên lưu raw AI response hay không.
* Làm sao tránh message bị treo `PENDING`.

Có thể bổ sung scheduled job:

```text
Tìm ASSISTANT PENDING quá 5 phút
    ↓
Chuyển FAILED
```

# 23. Xử lý lỗi

Các lỗi cần có:

```text
CONVERSATION_NOT_FOUND
CONVERSATION_ACCESS_DENIED
CONVERSATION_DELETED
MESSAGE_NOT_FOUND
DUPLICATE_MESSAGE
AI_SERVICE_TIMEOUT
AI_SERVICE_UNAVAILABLE
AI_INVALID_RESPONSE
AI_RATE_LIMITED
CHAT_STORAGE_ERROR
```

HTTP status đề xuất:

```text
400 Validation
401 Unauthorized
403 Access denied
404 Conversation/message not found
409 Duplicate hoặc optimistic lock conflict
429 Rate limit
502 AI response không hợp lệ
503 AI Service unavailable
504 AI timeout
500 Internal error
```

Tạo:

```text
ApiErrorResponse
GlobalExceptionHandler
```

Response lỗi:

```json
{
  "timestamp": "2026-07-17T22:30:02",
  "status": 503,
  "code": "AI_SERVICE_UNAVAILABLE",
  "message": "Chatbot tạm thời chưa thể trả lời. Vui lòng thử lại.",
  "path": "/api/chatbot/conversations/..."
}
```

# 24. Gateway và Eureka

Cấu hình API Gateway:

```yaml
- id: chatbot-service
  uri: lb://CHATBOT-SERVICE
  predicates:
    - Path=/api/chatbot/**
```

Không route public:

```text
/internal/ai/**
```

`chatbot-service` đăng ký Eureka:

```text
CHATBOT-SERVICE
```

`ai-chatbot-service` đăng ký:

```text
AI-CHATBOT-SERVICE
```

Hãy hướng dẫn cấu hình discovery và cách xử lý lỗi:

```text
Load balancer does not contain an instance
```

# 25. application.yaml

Hãy tạo cấu hình đầy đủ:

```yaml
server:
  port: 8090

spring:
  application:
    name: chatbot-service

  datasource:
    url: jdbc:mysql://localhost:3306/chatbot_db
    username: root
    password: ${CHATBOT_DB_PASSWORD}

  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: false

ai-chatbot:
  base-url: http://AI-CHATBOT-SERVICE
  internal-api-key: ${AI_CHATBOT_INTERNAL_API_KEY}
  connect-timeout-ms: 3000
  response-timeout-ms: 30000

chatbot:
  context:
    max-messages: 12
    max-characters: 12000
  pending-message-timeout-minutes: 5

jwt:
  secret: ${JWT_SECRET}
```

Nếu dùng Eureka và `WebClient`, hướng dẫn cấu hình load-balanced WebClient.

# 26. Mapper

Không trả entity trực tiếp.

Tạo mapper:

```text
ChatConversationMapper
ChatMessageMapper
ChatSourceMapper
```

Có thể dùng:

* Code thủ công.
* MapStruct.

Giai đoạn đầu ưu tiên code thủ công để dễ kiểm soát.

# 27. Logging và tracing

Mỗi request nên có:

```text
correlationId
conversationId
userMessageId
assistantMessageId
aiRequestId
```

Log các sự kiện:

```text
Chat request received
Conversation validated
User message saved
Assistant placeholder created
AI request started
AI response received
AI request failed
Assistant message completed
Sources saved
Conversation updated
```

Không log:

* JWT đầy đủ.
* API key.
* Password.
* Toàn bộ nội dung nhạy cảm.
* Dữ liệu cá nhân không cần thiết.

# 28. Rate limiting

Để tránh spam AI:

* Giới hạn số message mỗi user trong một khoảng thời gian.
* Không cho gửi message mới khi request trước vẫn đang PENDING nếu muốn.
* Giới hạn độ dài content.
* Có thể dùng Bucket4j hoặc Redis trong tương lai.

Giai đoạn đầu có thể triển khai:

* Kiểm tra message PENDING.
* Giới hạn độ dài.
* Cooldown ngắn theo user.

# 29. Quyền truy cập

CUSTOMER, STAFF, PROVIDER và ADMIN đều có thể dùng chatbot nếu hệ thống cho phép.

Tuy nhiên:

* Mỗi user chỉ xem conversation của mình.
* Không được truyền `userId` để xem người khác.
* ADMIN không tự động được xem lịch sử chat của người dùng nếu chưa có nghiệp vụ và quyền riêng tư rõ ràng.
* Endpoint quản trị lịch sử nên tách riêng nếu phát triển sau.

# 30. Câu hỏi cũ khi chính sách thay đổi

Khi AI policy index được rebuild:

* Tin nhắn cũ không thay đổi.
* Câu trả lời cũ giữ nguyên.
* Sources cũ giữ nguyên phiên bản chính sách đã sử dụng.
* Câu hỏi mới dùng index chính sách mới.
* Không chạy lại AI cho toàn bộ lịch sử cũ.
* Không rebuild database lịch sử chat.

Đây là hành vi bắt buộc.

# 31. Giao diện frontend cần hỗ trợ

Mặc dù prompt này tập trung backend, hãy mô tả API contract để frontend có thể:

* Tạo conversation.
* Hiển thị danh sách conversation.
* Gửi message.
* Hiển thị message PENDING.
* Hiển thị message COMPLETED.
* Hiển thị message FAILED.
* Bấm thử lại.
* Hiển thị nguồn chính sách.
* Phân trang lịch sử.
* Đổi tên conversation.
* Xóa conversation.
* Tránh gửi trùng bằng `clientRequestId`.

# 32. Test database

Hãy hướng dẫn kiểm tra:

```sql
SELECT * FROM chat_conversations;
SELECT * FROM chat_messages ORDER BY created_at;
SELECT * FROM chat_message_sources;
```

Cần chứng minh:

* USER và ASSISTANT là hai dòng riêng.
* ASSISTANT tham chiếu USER.
* Source gắn với ASSISTANT.
* Conversation đúng user.
* Soft delete không mất message.
* Duplicate request không tạo dòng mới.

# 33. Test API

## Test 1: tạo conversation

```text
POST /api/chatbot/conversations
```

Kiểm tra:

* Conversation được tạo.
* `user_id` lấy từ JWT.
* Không nhận userId từ body.

## Test 2: gửi message thành công

* USER được lưu.
* ASSISTANT PENDING được tạo.
* AI được gọi.
* ASSISTANT chuyển COMPLETED.
* Sources được lưu.
* Frontend nhận response.

## Test 3: gửi message về chính sách

Câu hỏi:

```text
Khi nhân viên đã đến nơi thì khách có được hủy không?
```

Kiểm tra:

* intent là `POLICY_QUESTION`.
* source có policy code.
* policy version được lưu.

## Test 4: AI timeout

* Giả lập AI chậm.
* ASSISTANT chuyển FAILED.
* USER message vẫn còn.
* Frontend nhận lỗi phù hợp.
* Có thể retry.

## Test 5: AI Service 503

* Tắt `ai-chatbot-service`.
* Gửi message.
* Không rollback USER message.
* ASSISTANT FAILED.
* Không trả stack trace.

## Test 6: duplicate request

* Gửi hai lần cùng `clientRequestId`.
* Chỉ có một USER message.
* Không gọi AI hai lần.

## Test 7: quyền truy cập

* User A tạo conversation.
* User B gọi xem.
* Nhận 403 hoặc 404 theo chiến lược bảo mật.

## Test 8: pagination

* Tạo nhiều message.
* Kiểm tra thứ tự và page.

## Test 9: retry

* Message FAILED.
* Gọi retry.
* AI thành công.
* Message được cập nhật đúng.

## Test 10: chính sách được cập nhật

* Hỏi chính sách trước khi Admin publish phiên bản mới.
* Lưu source version cũ.
* Admin publish policy mới tại AI Service.
* Hỏi lại.
* Câu trả lời mới dùng version mới.
* Câu trả lời cũ vẫn hiển thị version cũ.

# 34. Test bằng PowerShell

Hãy cung cấp lệnh:

* Tạo conversation.
* Gửi message.
* Xem history.
* Retry.
* Xóa conversation.
* Kiểm tra lỗi 403.
* Kiểm tra duplicate request.

Sử dụng:

```powershell
Invoke-RestMethod
```

với Bearer token.

# 35. Test tự động

Tạo test:

```text
ChatConversationServiceTest
ChatMessageServiceTest
ChatbotOrchestrationServiceTest
AiChatbotClientTest
ChatbotControllerIntegrationTest
```

Sử dụng:

* JUnit 5.
* Mockito.
* MockWebServer hoặc WireMock.
* Testcontainers MySQL nếu phù hợp.

Các case bắt buộc:

* Success.
* AI timeout.
* AI 503.
* Duplicate request.
* Access denied.
* Retry.
* Source persistence.
* Transaction rollback.

# 36. Thứ tự triển khai bắt buộc

Hãy hướng dẫn theo đúng thứ tự:

1. Kiểm tra code hiện tại.
2. Chốt trách nhiệm giữa hai service.
3. Chốt API contract với `ai-chatbot-service`.
4. Thiết kế database.
5. Tạo SQL migration.
6. Tạo enum.
7. Tạo entity.
8. Tạo repository.
9. Tạo DTO.
10. Tạo mapper.
11. Tạo JWT security.
12. Tạo Conversation Service.
13. Tạo API conversation.
14. Test conversation.
15. Tạo Message Service.
16. Tạo API gửi message chưa gọi AI.
17. Test lưu USER và ASSISTANT PENDING.
18. Tạo WebClient config.
19. Tạo AI client.
20. Test gọi AI bằng mock.
21. Tạo ChatContextService.
22. Tạo orchestration service.
23. Nối toàn bộ send-message flow.
24. Lưu sources.
25. Xử lý lỗi.
26. Tạo retry.
27. Tạo idempotency.
28. Tạo pending timeout cleanup.
29. Cấu hình Gateway và Eureka.
30. Test tích hợp thật với AI Service.
31. Test policy version.
32. Test toàn bộ luồng frontend.
33. Tối ưu và logging.

# 37. Yêu cầu cách hướng dẫn

Ở mỗi bước, hãy:

* Giải thích mục tiêu.
* Nêu file cần tạo.
* Nêu file cần sửa.
* Xem code hiện tại trước khi thay đổi.
* Không đoán cấu trúc class chưa được cung cấp.
* Yêu cầu tôi gửi đúng file cần thiết.
* Cung cấp code hoàn chỉnh sau khi sửa.
* Không lược bỏ import.
* Không dùng pseudo-code nếu có thể viết code thực tế.
* Ghi rõ vị trí file.
* Ghi rõ dependency cần thêm.
* Ghi rõ lệnh build.
* Ghi rõ cách chạy.
* Ghi rõ cách test.
* Ghi rõ kết quả mong đợi.
* Chỉ chuyển sang bước tiếp theo sau khi bước hiện tại build và test thành công.
* Giữ tương thích Java 21 và Spring Boot 3.5.0.
* Giữ tương thích với API Gateway, Eureka và JWT Ocean.
* Ưu tiên giải pháp đơn giản, ổn định, dễ demo.
* Không đưa toàn bộ code của mọi bước cùng lúc.
* Khi sửa một file, cung cấp toàn bộ nội dung file sau khi sửa.

# 38. Kết quả mong muốn

Sau khi hoàn thành, luồng phải là:

```text
Frontend gửi message
        ↓
API Gateway
        ↓
chatbot-service xác thực JWT
        ↓
Kiểm tra conversation
        ↓
Lưu USER message
        ↓
Tạo ASSISTANT PENDING
        ↓
Lấy history gần nhất
        ↓
Gọi ai-chatbot-service
        ↓
AI phân tích intent và RAG
        ↓
AI trả answer + sources
        ↓
chatbot-service lưu ASSISTANT
        ↓
Lưu policy sources
        ↓
Cập nhật conversation
        ↓
Trả response frontend
```

Khi AI lỗi:

```text
USER message vẫn được lưu
        ↓
ASSISTANT = FAILED
        ↓
Frontend hiển thị thử lại
```

Khi Admin cập nhật chính sách:

```text
ai-chatbot-service rebuild FAISS
        ↓
Câu hỏi mới dùng chính sách mới
        ↓
Lịch sử cũ không thay đổi
        ↓
Nguồn phiên bản cũ vẫn được giữ
```

Không được:

* Lưu cùng một lịch sử ở cả hai service.
* Để frontend gọi trực tiếp AI Service.
* Lấy userId từ request body.
* Giữ transaction database trong lúc chờ AI.
* Lưu câu hỏi và câu trả lời trong cùng một cột dữ liệu.
* Gửi toàn bộ lịch sử chat sang AI.
* Gọi AI hai lần khi frontend gửi trùng.
* Xóa lịch sử cũ khi chính sách được cập nhật.
