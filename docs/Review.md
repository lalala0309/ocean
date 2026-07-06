
# Xây dựng chức năng Review Service kết hợp AI Moderation trong hệ thống Ocean

## 1. Tổng quan kiến trúc

Chức năng kiểm duyệt đánh giá trong hệ thống Ocean được thiết kế theo mô hình microservices, tách riêng nghiệp vụ đánh giá, nghiệp vụ kiểm duyệt và mô hình AI thành các service độc lập.

Luồng tổng quát:

```text
Frontend
   |
   v
API Gateway
   |
   v
Review Service
   |
   v
Moderation Service
   |
   v
AI Moderation Service (FastAPI)
```

Các service chính tham gia:

```text
Review Service: 8088
Moderation Service: 8089
AI Moderation Service: 9000
Discovery Server: 8761
API Gateway: 8080
```

Trong đó:

- Review Service là service nghiệp vụ chính của chức năng đánh giá.
- Moderation Service là service trung gian chịu trách nhiệm kiểm duyệt, lưu log và tổng hợp kết quả.
- AI Moderation Service là service Python FastAPI chỉ xử lý mô hình AI, không ghi database.
- Review Service và Moderation Service giao tiếp bằng REST API thông qua OpenFeign.
- Moderation Service gọi AI Moderation Service trực tiếp qua URL `http://localhost:9000`.

---

## 2. Trách nhiệm từng service

## 2.1. Review Service

Review Service chịu trách nhiệm:

```text
Nhận đánh giá từ Frontend
Kiểm tra booking thông qua Booking Service
Kiểm tra quyền đánh giá của khách hàng
Kiểm tra booking đã hoàn thành hay chưa
Kiểm tra mỗi booking chỉ được đánh giá một lần
Upload nhiều ảnh đánh giá
Lưu review vào review_db
Lưu ảnh vào review_images
Gửi nội dung review sang Moderation Service
Nhận kết quả kiểm duyệt
Lưu điểm AI vào review_ai_scores
Cập nhật trạng thái review
Cập nhật trạng thái ảnh review
Trả kết quả cuối cùng về Frontend
```

Database sử dụng:

```text
review_db
```

Các bảng chính:

```text
reviews
review_images
review_ai_scores
review_replies
```

---

## 2.2. Moderation Service

Moderation Service chịu trách nhiệm:

```text
Nhận yêu cầu kiểm duyệt từ Review Service
Tạo moderation_logs cho text và image
Gọi AI Moderation Service để quét text
Gọi AI Moderation Service để quét từng ảnh
Lưu kết quả text vào text_scan_results
Lưu kết quả ảnh vào image_scan_results
Lưu blocked_contents nếu nội dung vi phạm
Tổng hợp điểm từ text và nhiều ảnh
Tính decision cuối cùng
Trả kết quả kiểm duyệt về Review Service
```

Database sử dụng:

```text
moderation_db
```

Các bảng chính:

```text
moderation_logs
text_scan_results
image_scan_results
blocked_contents
```

---

## 2.3. AI Moderation Service

AI Moderation Service là service FastAPI độc lập.

Service này:

```text
Không đăng ký Eureka
Không ghi database
Không xử lý nghiệp vụ review
Không biết user, provider, booking
Chỉ nhận text hoặc imageUrl
Chạy mô hình AI
Trả về JSON điểm số
```

AI sử dụng:

### Text Moderation

```text
Detoxify:
- toxicity
- severe_toxicity
- obscene
- threat
- insult
- identity_attack

PhoBERT Vietnamese Comment Classification:
- phân loại bình luận tiếng Việt

Vietnamese keyword matching:
- từ khóa toxic
- từ khóa đe dọa
- từ khóa spam
```

### Image Moderation

```text
NudeNet:
- adult content
- nudity detection

OpenAI CLIP ViT-B/32 Zero-shot:
- safe image
- violence
- blood
- gore
- dead body
- weapon
- horror
```

---

# 3. API tổng quan

## 3.1. Review Service API

```http
POST /api/reviews
```

Tạo đánh giá mới, upload ảnh và gửi đi kiểm duyệt.

```http
GET /api/reviews/provider/{providerId}
```

Lấy danh sách đánh giá theo nhà cung cấp.

```http
GET /api/reviews/service/{serviceId}
```

Lấy danh sách đánh giá theo dịch vụ.

```http
GET /api/reviews/user/{userId}
```

Lấy danh sách đánh giá của người dùng.

```http
PUT /api/reviews/{id}
```

Cập nhật đánh giá.

```http
DELETE /api/reviews/{id}
```

Xóa hoặc ẩn đánh giá.

```http
POST /api/reviews/{id}/reply
```

Nhà cung cấp phản hồi đánh giá.

---

## 3.2. Moderation Service API

```http
POST /api/moderation/review
```

Nhận review từ Review Service và thực hiện kiểm duyệt.

```http
GET /api/moderation/logs/{id}
```

Xem chi tiết log kiểm duyệt.

---

## 3.3. AI Moderation Service API

```http
POST /text/scan
```

Quét nội dung văn bản.

```http
POST /image/scan
```

Quét ảnh thông qua `imageUrl`.

```http
POST /image/upload
```

API phụ để test trực tiếp bằng Swagger/Postman bằng cách upload file ảnh.

---

# 4. DTO giữa Review Service và Moderation Service

## 4.1. ReviewModerationRequestDTO

DTO này được Review Service gửi sang Moderation Service.

```java
public class ReviewModerationRequestDTO {
    private Long reviewId;
    private Long bookingId;
    private Long userId;
    private Long providerId;
    private Long serviceId;
    private Integer rating;
    private String comment;
    private List<String> imageUrls;
}
```

JSON tương ứng:

```json
{
  "reviewId": 20,
  "bookingId": 12,
  "userId": 6,
  "providerId": 4,
  "serviceId": 18,
  "rating": 5,
  "comment": "Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp.",
  "imageUrls": [
    "/uploads/reviews/abc.jpg",
    "/uploads/reviews/xyz.jpg"
  ]
}
```

Ý nghĩa:

| Field | Ý nghĩa |
|---|---|
| reviewId | ID đánh giá trong review_db |
| bookingId | ID đơn đặt dịch vụ |
| userId | ID khách hàng gửi đánh giá |
| providerId | ID nhà cung cấp |
| serviceId | ID dịch vụ |
| rating | Số sao đánh giá |
| comment | Nội dung đánh giá |
| imageUrls | Danh sách ảnh đánh giá |

---

## 4.2. ReviewModerationResponseDTO

DTO này được Moderation Service trả về cho Review Service.

```java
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
```

JSON tương ứng:

```json
{
  "isSafe": true,
  "decision": "SAFE",
  "moderationLogId": 31,

  "toxicityScore": 0.02,
  "spamScore": 0.01,
  "hateSpeechScore": 0.00,

  "violenceScore": 0.03,
  "bloodScore": 0.01,
  "goreScore": 0.00,
  "deadBodyScore": 0.00,
  "weaponScore": 0.01,
  "horrorScore": 0.02,
  "adultContentScore": 0.01,

  "confidenceScore": 0.03
}
```

Ý nghĩa:

| Field | Ý nghĩa |
|---|---|
| isSafe | Nội dung có an toàn không |
| decision | Kết luận cuối cùng: SAFE, FLAGGED, BLOCKED, REVIEW_REQUIRED |
| moderationLogId | ID log kiểm duyệt chính |
| toxicityScore | Điểm độc hại của văn bản |
| spamScore | Điểm spam |
| hateSpeechScore | Điểm xúc phạm/thù ghét |
| violenceScore | Điểm bạo lực trong ảnh |
| bloodScore | Điểm máu trong ảnh |
| goreScore | Điểm máu me/thương tích nghiêm trọng |
| deadBodyScore | Điểm xác chết |
| weaponScore | Điểm vũ khí |
| horrorScore | Điểm kinh dị/ma quỷ |
| adultContentScore | Điểm nội dung người lớn |
| confidenceScore | Điểm vi phạm cao nhất |

---

# 5. DTO giữa Moderation Service và AI Moderation Service

## 5.1. AiTextScanRequestDTO

```java
public class AiTextScanRequestDTO {
    private String text;
}
```

JSON gửi sang AI Service:

```json
{
  "text": "Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp."
}
```

---

## 5.2. AiTextScanResponseDTO

```java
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
```

JSON AI Service trả về:

```json
{
  "toxicityScore": 0.02,
  "spamScore": 0.01,
  "hateSpeechScore": 0.00,
  "confidenceScore": 0.02,
  "isSafe": true,
  "decision": "SAFE",
  "detectedLanguage": "vi",
  "reason": "safe"
}
```

---

## 5.3. AiImageScanRequestDTO

```java
public class AiImageScanRequestDTO {
    private String imageUrl;
}
```

JSON gửi sang AI Service:

```json
{
  "imageUrl": "/uploads/reviews/abc.jpg"
}
```

---

## 5.4. AiImageScanResponseDTO

```java
public class AiImageScanResponseDTO {

    private BigDecimal adultContentScore;
    private Boolean nudityDetected;

    private BigDecimal violenceScore;
    private BigDecimal bloodScore;
    private BigDecimal goreScore;
    private BigDecimal deadBodyScore;
    private BigDecimal weaponScore;
    private BigDecimal horrorScore;

    private BigDecimal confidenceScore;

    private Boolean isSafe;
    private String decision;
    private String objectDetected;
}
```

JSON AI Service trả về:

```json
{
  "adultContentScore": 0.01,
  "nudityDetected": false,

  "violenceScore": 0.03,
  "bloodScore": 0.01,
  "goreScore": 0.00,
  "deadBodyScore": 0.00,
  "weaponScore": 0.01,
  "horrorScore": 0.02,

  "confidenceScore": 0.03,

  "isSafe": true,
  "decision": "SAFE",

  "objectDetected": "[{\"type\":\"clip_classification\",\"scores\":{\"a safe normal image\":0.90,\"a violent scene\":0.03}}]"
}
```

Ý nghĩa `objectDetected`:

```text
objectDetected là chuỗi JSON chứa toàn bộ kết quả phát hiện chi tiết của NudeNet và CLIP.
Nó được lưu lại để admin hoặc hệ thống có thể truy vết AI đã phát hiện điều gì.
```

---

# 6. Entity chính trong Review Service

## 6.1. Review

```java
public class Review {
    private Long reviewId;
    private Long bookingId;
    private Long userId;
    private Long providerId;
    private Long serviceId;
    private Integer rating;
    private String comment;
    private ReviewStatus status;
    private ModerationStatus moderationStatus;
    private Integer helpfulCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<ReviewImage> images;
    private ReviewReply reply;
    private ReviewAiScore aiScore;
}
```

Trạng thái:

```java
public enum ReviewStatus {
    PENDING,
    VISIBLE,
    HIDDEN,
    BLOCKED
}
```

```java
public enum ModerationStatus {
    NOT_SCANNED,
    SCANNING,
    SAFE,
    FLAGGED,
    BLOCKED
}
```

---

## 6.2. ReviewImage

```java
public class ReviewImage {
    private Long imageId;
    private Review review;
    private String imageUrl;
    private ModerationStatus moderationStatus;
    private Integer displayOrder;
    private LocalDateTime createdAt;
}
```

---

## 6.3. ReviewAiScore

```java
public class ReviewAiScore {
    private Long scoreId;
    private Review review;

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
    private Boolean isSafe;
    private AiDecision aiDecision;
    private Long moderationLogId;
    private LocalDateTime scannedAt;
    private LocalDateTime createdAt;
}
```

Enum:

```java
public enum AiDecision {
    SAFE,
    FLAGGED,
    BLOCKED,
    REVIEW_REQUIRED
}
```

---

# 7. Entity chính trong Moderation Service

## 7.1. ModerationLog

```java
public class ModerationLog {
    private Long logId;
    private SourceType sourceType;
    private Long sourceId;
    private Long userId;
    private ContentType contentType;
    private ModerationLogStatus status;
    private LocalDateTime processedAt;
}
```

Ý nghĩa:

```text
sourceType = REVIEW hoặc IMAGE
sourceId = reviewId
contentType = TEXT hoặc IMAGE
status = PENDING, PROCESSED, FAILED
```

---

## 7.2. TextScanResult

```java
public class TextScanResult {
    private Long resultId;
    private ModerationLog log;
    private Boolean isSafe;
    private BigDecimal toxicityScore;
    private BigDecimal spamScore;
    private BigDecimal hateSpeechScore;
    private String detectedLanguage;
    private String reason;
    private LocalDateTime createdAt;
}
```

---

## 7.3. ImageScanResult

```java
public class ImageScanResult {
    private Long resultId;
    private ModerationLog log;

    private Boolean isSafe;

    private BigDecimal violenceScore;
    private BigDecimal bloodScore;
    private BigDecimal goreScore;
    private BigDecimal deadBodyScore;
    private BigDecimal weaponScore;
    private BigDecimal horrorScore;

    private BigDecimal adultContentScore;
    private Boolean nudityDetected;

    private String objectDetected;
    private BigDecimal confidenceScore;

    private LocalDateTime createdAt;
}
```

---

## 7.4. BlockedContent

```java
public class BlockedContent {
    private Long blockedId;
    private SourceType sourceType;
    private Long sourceId;
    private Long userId;
    private String reason;
    private BlockLevel blockLevel;
    private ActionTaken actionTaken;
}
```

Khi có vi phạm, Moderation Service lưu nội dung bị chặn vào bảng này để phục vụ kiểm tra sau.

---

# 8. Luồng nghiệp vụ tạo đánh giá

## Bước 1: Frontend gửi đánh giá

Endpoint:

```http
POST /api/reviews
Content-Type: multipart/form-data
```

FormData:

```javascript
formData.append("userId", 6);
formData.append("bookingId", 12);
formData.append("rating", 5);
formData.append("comment", "Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp.");
formData.append("images", file1);
formData.append("images", file2);
```

---

## Bước 2: Review Service kiểm tra booking

Review Service gọi Booking Service:

```http
GET /api/bookings/{bookingId}
```

Booking Service trả về:

```json
{
  "bookingId": 12,
  "customerId": 6,
  "providerId": 4,
  "serviceId": 18,
  "status": "COMPLETED"
}
```

Review Service kiểm tra:

```text
booking tồn tại
booking.customerId == userId
booking.status == COMPLETED
booking chưa có review
rating nằm trong khoảng 1 đến 5
```

Nếu sai:

```json
{
  "message": "Chỉ được đánh giá đơn đã hoàn thành"
}
```

---

## Bước 3: Review Service lưu review tạm

Review Service lưu vào `reviews`:

```text
booking_id = 12
user_id = 6
provider_id = 4
service_id = 18
rating = 5
comment = Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp.
status = PENDING
moderation_status = SCANNING
helpful_count = 0
```

Nếu có ảnh, lưu vào `review_images`:

```text
review_id = 20
image_url = /uploads/reviews/abc.jpg
moderation_status = SCANNING
display_order = 0
```

```text
review_id = 20
image_url = /uploads/reviews/xyz.jpg
moderation_status = SCANNING
display_order = 1
```

---

## Bước 4: Review Service gọi Moderation Service

Endpoint:

```http
POST /api/moderation/review
Content-Type: application/json
```

JSON:

```json
{
  "reviewId": 20,
  "bookingId": 12,
  "userId": 6,
  "providerId": 4,
  "serviceId": 18,
  "rating": 5,
  "comment": "Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp.",
  "imageUrls": [
    "/uploads/reviews/abc.jpg",
    "/uploads/reviews/xyz.jpg"
  ]
}
```

---

## Bước 5: Moderation Service xử lý text

Nếu `comment` không rỗng:

1. Tạo `moderation_logs` cho text.
2. Gọi AI Service `/text/scan`.
3. Lưu kết quả vào `text_scan_results`.
4. Cập nhật log thành `PROCESSED`.
5. Nếu AI lỗi thì log thành `FAILED` và decision là `REVIEW_REQUIRED`.

Request sang AI:

```json
{
  "text": "Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp."
}
```

Response từ AI:

```json
{
  "toxicityScore": 0.02,
  "spamScore": 0.01,
  "hateSpeechScore": 0.00,
  "confidenceScore": 0.02,
  "isSafe": true,
  "decision": "SAFE",
  "detectedLanguage": "vi",
  "reason": "safe"
}
```

---

## Bước 6: Moderation Service xử lý ảnh

Với mỗi ảnh trong `imageUrls`:

1. Tạo `moderation_logs` cho ảnh.
2. Gọi AI Service `/image/scan`.
3. Lưu kết quả vào `image_scan_results`.
4. Cập nhật log thành `PROCESSED`.
5. Nếu ảnh vi phạm, lưu `blocked_contents`.
6. Nếu AI lỗi thì log thành `FAILED` và decision là `REVIEW_REQUIRED`.

Request sang AI:

```json
{
  "imageUrl": "/uploads/reviews/abc.jpg"
}
```

Response từ AI:

```json
{
  "adultContentScore": 0.01,
  "nudityDetected": false,

  "violenceScore": 0.03,
  "bloodScore": 0.01,
  "goreScore": 0.00,
  "deadBodyScore": 0.00,
  "weaponScore": 0.01,
  "horrorScore": 0.02,

  "confidenceScore": 0.03,

  "isSafe": true,
  "decision": "SAFE",

  "objectDetected": "[]"
}
```

---

## Bước 7: Moderation Service tổng hợp kết quả

Nếu review có nhiều ảnh, Moderation Service lấy điểm cao nhất của từng loại:

```text
maxViolenceScore
maxBloodScore
maxGoreScore
maxDeadBodyScore
maxWeaponScore
maxHorrorScore
maxAdultScore
```

Ví dụ:

```text
Ảnh 1: weaponScore = 0.10
Ảnh 2: weaponScore = 0.82
Ảnh 3: weaponScore = 0.20

Kết quả trả về Review Service:
weaponScore = 0.82
```

---

# 9. Quy tắc quyết định

## 9.1. SAFE

Điều kiện:

```text
Không có điểm nào vượt ngưỡng vi phạm
AI xử lý thành công
isSafe = true
```

Kết quả:

```text
decision = SAFE
```

---

## 9.2. FLAGGED

Điều kiện:

```text
toxicityScore >= 0.60
spamScore >= 0.70
hateSpeechScore >= 0.60
adultContentScore >= 0.50
violenceScore >= 0.60
bloodScore >= 0.60
goreScore >= 0.50
deadBodyScore >= 0.50
weaponScore >= 0.60
horrorScore >= 0.60
```

Kết quả:

```text
decision = FLAGGED
isSafe = false
```

Ý nghĩa:

```text
Nội dung có dấu hiệu vi phạm nhưng chưa đủ nghiêm trọng để chặn hoàn toàn.
Review sẽ bị ẩn và có thể cần admin xem lại.
```

---

## 9.3. BLOCKED

Điều kiện:

```text
toxicityScore >= 0.95
hateSpeechScore >= 0.90
adultContentScore >= 0.80
nudityDetected = true
violenceScore >= 0.90
bloodScore >= 0.85
goreScore >= 0.80
deadBodyScore >= 0.80
weaponScore >= 0.90
horrorScore >= 0.85
```

Kết quả:

```text
decision = BLOCKED
isSafe = false
```

Ý nghĩa:

```text
Nội dung vi phạm nghiêm trọng và không được hiển thị.
Review chuyển sang trạng thái BLOCKED.
```

---

## 9.4. REVIEW_REQUIRED

Điều kiện:

```text
AI Service lỗi
Không gọi được AI Service
AI trả response không hợp lệ
confidenceScore < 0.45 trong trường hợp cần đánh giá thủ công
```

Kết quả:

```text
decision = REVIEW_REQUIRED
isSafe = false
```

Ý nghĩa:

```text
Hệ thống không đủ chắc chắn để tự động quyết định.
Review giữ trạng thái PENDING hoặc FLAGGED để admin kiểm tra.
```

---

# 10. Moderation Service trả kết quả về Review Service

Ví dụ an toàn:

```json
{
  "isSafe": true,
  "decision": "SAFE",
  "moderationLogId": 31,

  "toxicityScore": 0.02,
  "spamScore": 0.01,
  "hateSpeechScore": 0.00,

  "violenceScore": 0.03,
  "bloodScore": 0.01,
  "goreScore": 0.00,
  "deadBodyScore": 0.00,
  "weaponScore": 0.01,
  "horrorScore": 0.02,
  "adultContentScore": 0.01,

  "confidenceScore": 0.03
}
```

Ví dụ bị chặn:

```json
{
  "isSafe": false,
  "decision": "BLOCKED",
  "moderationLogId": 31,

  "toxicityScore": 0.02,
  "spamScore": 0.01,
  "hateSpeechScore": 0.00,

  "violenceScore": 0.10,
  "bloodScore": 0.91,
  "goreScore": 0.85,
  "deadBodyScore": 0.20,
  "weaponScore": 0.15,
  "horrorScore": 0.30,
  "adultContentScore": 0.02,

  "confidenceScore": 0.91
}
```

Ví dụ cần admin duyệt:

```json
{
  "isSafe": false,
  "decision": "REVIEW_REQUIRED",
  "moderationLogId": 31,

  "toxicityScore": 0.10,
  "spamScore": 0.05,
  "hateSpeechScore": 0.02,

  "violenceScore": 0.30,
  "bloodScore": 0.20,
  "goreScore": 0.15,
  "deadBodyScore": 0.10,
  "weaponScore": 0.12,
  "horrorScore": 0.18,
  "adultContentScore": 0.10,

  "confidenceScore": 0.30
}
```

---

# 11. Review Service cập nhật review_db

Review Service nhận `ReviewModerationResponseDTO`, sau đó:

## Nếu decision = SAFE

```text
reviews.status = VISIBLE
reviews.moderation_status = SAFE
review_images.moderation_status = SAFE
review_ai_scores.ai_decision = SAFE
```

## Nếu decision = FLAGGED

```text
reviews.status = HIDDEN
reviews.moderation_status = FLAGGED
review_images.moderation_status = FLAGGED
review_ai_scores.ai_decision = FLAGGED
```

## Nếu decision = BLOCKED

```text
reviews.status = BLOCKED
reviews.moderation_status = BLOCKED
review_images.moderation_status = BLOCKED
review_ai_scores.ai_decision = BLOCKED
```

## Nếu decision = REVIEW_REQUIRED

```text
reviews.status = PENDING
reviews.moderation_status = FLAGGED
review_images.moderation_status = FLAGGED
review_ai_scores.ai_decision = REVIEW_REQUIRED
```

---

# 12. Review Service lưu review_ai_scores

Dữ liệu lưu:

```text
review_id = 20

toxicity_score = 0.02
spam_score = 0.01
hate_speech_score = 0.00

violence_score = 0.03
blood_score = 0.01
gore_score = 0.00
dead_body_score = 0.00
weapon_score = 0.01
horror_score = 0.02
adult_content_score = 0.01

confidence_score = 0.03
is_safe = true
ai_decision = SAFE
moderation_log_id = 31
scanned_at = now
```

---

# 13. Review Service trả kết quả về Frontend

## Review an toàn

```json
{
  "reviewId": 20,
  "bookingId": 12,
  "userId": 6,
  "providerId": 4,
  "serviceId": 18,
  "rating": 5,
  "comment": "Dịch vụ rất tốt, nhân viên làm việc chuyên nghiệp.",
  "status": "VISIBLE",
  "moderationStatus": "SAFE",
  "imageUrls": [
    "/uploads/reviews/abc.jpg",
    "/uploads/reviews/xyz.jpg"
  ],
  "createdAt": "2026-06-28T10:20:30"
}
```

## Review bị gắn cờ

```json
{
  "reviewId": 20,
  "bookingId": 12,
  "userId": 6,
  "providerId": 4,
  "serviceId": 18,
  "rating": 5,
  "comment": "Nội dung đang chờ kiểm duyệt.",
  "status": "HIDDEN",
  "moderationStatus": "FLAGGED",
  "imageUrls": [
    "/uploads/reviews/abc.jpg"
  ],
  "createdAt": "2026-06-28T10:20:30"
}
```

## Review bị chặn

```json
{
  "reviewId": 20,
  "bookingId": 12,
  "userId": 6,
  "providerId": 4,
  "serviceId": 18,
  "rating": 5,
  "comment": "Nội dung không được hiển thị do vi phạm chính sách.",
  "status": "BLOCKED",
  "moderationStatus": "BLOCKED",
  "imageUrls": [
    "/uploads/reviews/abc.jpg"
  ],
  "createdAt": "2026-06-28T10:20:30"
}
```

---

# 14. Sequence Diagram dạng text

```text
Frontend
  |
  | POST /api/reviews
  v
Review Service
  |
  | GET /api/bookings/{bookingId}
  v
Booking Service
  |
  | booking info
  v
Review Service
  |
  | save reviews, review_images
  v
review_db
  |
  | POST /api/moderation/review
  v
Moderation Service
  |
  | create moderation_logs
  v
moderation_db
  |
  | POST /text/scan
  v
AI Moderation Service
  |
  | text scores
  v
Moderation Service
  |
  | POST /image/scan
  v
AI Moderation Service
  |
  | image scores
  v
Moderation Service
  |
  | save text_scan_results, image_scan_results
  | calculate final decision
  v
moderation_db
  |
  | moderation result
  v
Review Service
  |
  | update reviews, review_images, review_ai_scores
  v
review_db
  |
  | final response
  v
Frontend
```

---

# 15. Activity Flow

```text
Người dùng gửi đánh giá
        |
        v
Review Service kiểm tra booking
        |
        v
Booking hợp lệ?
        |
   +----+----+
   |         |
 Không      Có
   |         |
 Trả lỗi    Lưu review PENDING
             |
             v
        Upload ảnh review
             |
             v
        Gửi sang Moderation Service
             |
             v
        Quét text bằng AI
             |
             v
        Quét từng ảnh bằng AI
             |
             v
        Tổng hợp điểm AI
             |
             v
        Tính decision
             |
   +---------+----------+----------+---------------+
   |                    |          |               |
 SAFE               FLAGGED    BLOCKED      REVIEW_REQUIRED
   |                    |          |               |
 VISIBLE             HIDDEN     BLOCKED      PENDING/FLAGGED
   |                    |          |               |
 Lưu AI score         Lưu AI score Lưu AI score Lưu AI score
   |
   v
Trả kết quả về Frontend
```

---

# 16. Giải thích điểm AI

## Text scores

| Score | Ý nghĩa |
|---|---|
| toxicityScore | Mức độ độc hại chung của bình luận |
| spamScore | Mức độ quảng cáo, spam, lừa đảo |
| hateSpeechScore | Mức độ xúc phạm, thù ghét, công kích |

## Image scores

| Score | Ý nghĩa |
|---|---|
| adultContentScore | Điểm nội dung người lớn |
| nudityDetected | Có phát hiện khỏa thân hay không |
| violenceScore | Điểm bạo lực |
| bloodScore | Điểm máu |
| goreScore | Điểm máu me, thương tích nghiêm trọng |
| deadBodyScore | Điểm xác chết |
| weaponScore | Điểm vũ khí |
| horrorScore | Điểm kinh dị, ma quỷ |
| confidenceScore | Điểm vi phạm cao nhất |

---

# 17. Ghi chú triển khai

```text
Entity không truyền trực tiếp giữa các service.
Các service giao tiếp bằng DTO.
Review Service ghi review_db.
Moderation Service ghi moderation_db.
AI Moderation Service không ghi database.
FastAPI chạy độc lập ở port 9000.
Spring Boot service dùng OpenFeign.
AI Service không cần đăng ký Eureka.

```
