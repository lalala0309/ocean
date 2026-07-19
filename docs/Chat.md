# Xây dựng Chat Service cho hệ thống Ocean

## 1. Bối cảnh hệ thống

Ocean là hệ thống Spring Boot Microservices gồm:

- Discovery Server
- API Gateway
- Auth Service
- Provider Service
- Service Service
- Booking Service
- Review Service
- Complaint Service
- Moderation Service
- AI Moderation Service
- Chat Service

Chat Service sử dụng database riêng:

chat_db

Chat Service tuyệt đối không được truy cập trực tiếp database của service khác.

Nếu cần dữ liệu từ Auth, Provider, Booking thì phải gọi qua:

- OpenFeign
- REST API

Chat Service sử dụng:

- Spring Boot
- Spring WebSocket
- STOMP
- SockJS
- MySQL

Mục tiêu là xây dựng hệ thống chat realtime theo kiến trúc microservices, hỗ trợ chat giữa khách hàng, chủ cửa hàng, nhân viên và phòng nội bộ cửa hàng.

---

# 2. Quy tắc theo loại nhà cung cấp

Ocean có 2 loại nhà cung cấp:

## 2.1 SERVICE_PROVIDER_ORGANIZATION

Có:

- Chủ cửa hàng
- Nhiều nhân viên

Được dùng các loại phòng:

- INTERNAL_STORE
- STORE_CUSTOMER
- OWNER_STAFF
- BOOKING_STAFF_CUSTOMER

## 2.2 SERVICE_PROVIDER_INDIVIDUAL

Chỉ có:

- Chủ cửa hàng

Không có nhân viên.

Chỉ dùng:

- STORE_CUSTOMER

Không tạo:

- INTERNAL_STORE
- OWNER_STAFF
- BOOKING_STAFF_CUSTOMER

Trong mọi booking, chủ cửa hàng chính là người trực tiếp thực hiện dịch vụ. Khách hàng trao đổi trực tiếp với chủ cửa hàng qua STORE_CUSTOMER.

---

# 3. Các loại phòng chat

## 3.1 INTERNAL_STORE

Nhóm chat nội bộ cửa hàng.

Chỉ áp dụng cho:

SERVICE_PROVIDER_ORGANIZATION

Thành viên:

- Chủ cửa hàng
- Toàn bộ nhân viên

Quy tắc:

- Khi cửa hàng tổ chức được tạo thì tạo phòng INTERNAL_STORE.
- Chủ cửa hàng tự động tham gia.
- Nhân viên mới tự động tham gia.
- Nhân viên nghỉ việc thì bị vô hiệu hóa khỏi phòng, không xóa lịch sử.

Đây là phòng nhiều người.

---

## 3.2 STORE_CUSTOMER

Phòng chat giữa:

- Một khách hàng
- Một cửa hàng

Áp dụng cho cả:

- SERVICE_PROVIDER_ORGANIZATION
- SERVICE_PROVIDER_INDIVIDUAL

Quy tắc:

- Mỗi khách hàng chỉ có một phòng với một cửa hàng.
- Nếu phòng đã tồn tại thì mở lại.
- Nếu chưa tồn tại thì tạo mới.

Với SERVICE_PROVIDER_ORGANIZATION:

- Thành viên ban đầu gồm khách hàng và chủ cửa hàng.
- Sau này có thể mở rộng thêm nhân viên hỗ trợ.

Với SERVICE_PROVIDER_INDIVIDUAL:

- Thành viên gồm khách hàng và chủ cửa hàng.
- Không có nhân viên.

---

## 3.3 OWNER_STAFF

Phòng 1-1 giữa:

- Chủ cửa hàng
- Một nhân viên

Chỉ áp dụng cho:

SERVICE_PROVIDER_ORGANIZATION

Quy tắc:

- Mỗi nhân viên chỉ có một phòng riêng với chủ cửa hàng.
- Nếu phòng đã tồn tại thì mở lại.
- Nếu nhân viên nghỉ việc thì không xóa phòng, chỉ vô hiệu hóa quyền gửi/xem tùy nghiệp vụ.
- Vẫn giữ lịch sử chat.

Với SERVICE_PROVIDER_INDIVIDUAL:

- Không tạo phòng OWNER_STAFF.

---

## 3.4 BOOKING_STAFF_CUSTOMER

Phòng 1-1 giữa:

- Khách hàng
- Nhân viên được phân công booking

Chỉ áp dụng cho:

SERVICE_PROVIDER_ORGANIZATION

Điều kiện:

- Booking tồn tại.
- Booking có nhân viên được phân công.
- Customer đúng.
- Staff đúng.
- Booking chưa kết thúc.

Nếu booking có trạng thái:

- COMPLETED
- CANCELLED
- REJECTED

Thì:

- Không được gửi tin nhắn mới.
- Vẫn được xem lịch sử.

Với SERVICE_PROVIDER_INDIVIDUAL:

- Không tạo phòng BOOKING_STAFF_CUSTOMER.
- Khách hàng tiếp tục dùng STORE_CUSTOMER để chat trực tiếp với chủ cửa hàng.

---

# 4. Loại tin nhắn

Hiện hỗ trợ:

- TEXT
- IMAGE
- SYSTEM

Chưa hỗ trợ:

- Video
- Voice
- File

---

# 5. Database

Chat Service chỉ sử dụng:

chat_db

Các bảng:

- chat_rooms
- chat_room_members
- messages
- message_attachments
- message_reads
- chat_violations

Không tạo Foreign Key sang database khác:

- auth_db
- provider_db
- booking_db

Chat Service chỉ lưu ID của các service khác.

---

# 6. Entity chính

## 6.1 chat_rooms

Lưu thông tin phòng chat.

Các thông tin chính:

- roomId
- roomKey
- roomType
- providerId
- ownerUserId
- customerId
- employeeId
- staffUserId
- bookingId
- roomName
- status
- lockedReason
- createdAt
- updatedAt
- lastMessageAt

## 6.2 chat_room_members

Lưu thành viên của phòng.

Các thông tin chính:

- memberId
- roomId
- userId
- memberRole
- displayName
- avatarUrl
- providerId
- employeeId
- isActive
- joinedAt
- leftAt

## 6.3 messages

Lưu tin nhắn.

Các thông tin chính:

- messageId
- roomId
- senderId
- senderRole
- messageType
- content
- moderationStatus
- isDeleted
- createdAt

## 6.4 message_attachments

Lưu ảnh đính kèm của tin nhắn.

Các thông tin chính:

- attachmentId
- messageId
- fileUrl
- fileType
- fileName
- fileSize
- createdAt

## 6.5 message_reads

Lưu trạng thái đã đọc.

Khóa chính gồm:

- messageId
- userId

Thông tin:

- readAt

## 6.6 chat_violations

Lưu vi phạm nếu sau này tích hợp AI Moderation.

Thông tin chính:

- violationId
- messageId
- violationType
- aiScore
- reason
- createdAt

---

# 7. Enum

## RoomType

- INTERNAL_STORE
- STORE_CUSTOMER
- OWNER_STAFF
- BOOKING_STAFF_CUSTOMER

## RoomStatus

- ACTIVE
- LOCKED
- BLOCKED
- CLOSED

## MemberRole

- OWNER
- STAFF
- CUSTOMER
- SYSTEM

## MessageType

- TEXT
- IMAGE
- SYSTEM

## ModerationStatus

- PENDING
- APPROVED
- BLOCKED
- FLAGGED

---

# 8. API nội bộ Auth Service

Base URL:

/api/users/internal

## Lấy thông tin người dùng

GET /api/users/internal/{userId}/chat-info

Response:

- authId
- fullName
- email
- phone
- avatarUrl
- roleName
- roleDisplay
- status

Dùng để:

- Hiển thị tên người dùng.
- Hiển thị avatar.
- Kiểm tra trạng thái ACTIVE.
- Xác định vai trò người dùng.

---

# 9. API nội bộ Provider Service

Base URL:

/api/providers/internal/chat

## Lấy thông tin cửa hàng

GET /api/providers/internal/chat/{providerId}/chat-info

Response:

- providerId
- ownerUserId
- providerType
- shopName
- avatarUrl
- status
- open

Dùng để:

- Kiểm tra loại nhà cung cấp.
- Lấy chủ cửa hàng.
- Hiển thị tên cửa hàng.
- Hiển thị avatar cửa hàng.

---

## Lấy danh sách nhân viên

GET /api/providers/internal/chat/{providerId}/employees

Response danh sách:

- employeeId
- providerId
- userId
- displayName
- avatarUrl
- workStatus
- active
- shopName

Dùng để:

- Thêm nhân viên vào INTERNAL_STORE.
- Tạo phòng OWNER_STAFF.
- Kiểm tra nhân viên thuộc cửa hàng.

---

## Kiểm tra nhân viên theo userId

GET /api/providers/internal/chat/{providerId}/employees/user/{staffUserId}

Response:

- employeeId
- providerId
- userId
- displayName
- avatarUrl
- workStatus
- active
- shopName

Dùng để:

- Kiểm tra nhân viên thuộc provider.
- Kiểm tra nhân viên còn hoạt động.
- Tạo OWNER_STAFF.
- Tạo BOOKING_STAFF_CUSTOMER.

---

# 10. API nội bộ Booking Service

Base URL:

/api/bookings/internal/chat

## Lấy thông tin Booking

GET /api/bookings/internal/chat/{bookingId}/chat-info

Response:

- bookingId
- customerId
- providerId
- employeeId
- staffUserId
- bookingStatus
- serviceName
- packageName
- scheduledTime
- staffName
- staffPhone

Dùng để:

- Tạo phòng BOOKING_STAFF_CUSTOMER.
- Lấy customer.
- Lấy staff được phân công.
- Hiển thị tên dịch vụ/gói dịch vụ.

---

## Kiểm tra quyền chat theo Booking

GET /api/bookings/internal/chat/{bookingId}/chat-permission

Query:

- customerId
- staffUserId

Response:

- allowed
- reason
- bookingId
- customerId
- providerId
- staffUserId
- bookingStatus

Dùng để quyết định có cho gửi tin nhắn trong phòng BOOKING_STAFF_CUSTOMER hay không.

---

# 11. REST API Chat Service

Base URL:

/api/chat

---

## 11.1 Quản lý phòng chat

### Tạo hoặc mở INTERNAL_STORE

POST /api/chat/rooms/internal-store

Request:

{
  "providerId": 4
}

Response:

{
  "roomId": 1,
  "roomKey": "INTERNAL_STORE:4",
  "roomType": "INTERNAL_STORE",
  "providerId": 4,
  "bookingId": null,
  "customerId": null,
  "staffUserId": null,
  "roomName": "Nội bộ - Pet Shop",
  "status": "ACTIVE",
  "lastMessageAt": "2026-07-01T07:01:28"
}

Chỉ cho SERVICE_PROVIDER_ORGANIZATION.

---

### Tạo hoặc mở STORE_CUSTOMER

POST /api/chat/rooms/store-customer

Request:

{
  "providerId": 4,
  "customerId": 5
}

Response:

{
  "roomId": 1,
  "roomKey": "STORE_CUSTOMER:4:5",
  "roomType": "STORE_CUSTOMER",
  "providerId": 4,
  "bookingId": null,
  "customerId": 5,
  "staffUserId": null,
  "roomName": "Pet Shop",
  "status": "ACTIVE",
  "lastMessageAt": "2026-07-01T07:01:28"
}

Áp dụng cho cả ORGANIZATION và INDIVIDUAL.

---

### Tạo hoặc mở OWNER_STAFF

POST /api/chat/rooms/owner-staff

Request:

{
  "providerId": 4,
  "staffUserId": 16
}

Response:

{
  "roomId": 2,
  "roomKey": "OWNER_STAFF:4:16",
  "roomType": "OWNER_STAFF",
  "providerId": 4,
  "bookingId": null,
  "customerId": null,
  "staffUserId": 16,
  "roomName": "Nhân viên A",
  "status": "ACTIVE",
  "lastMessageAt": "2026-07-01T07:07:23"
}

Chỉ cho SERVICE_PROVIDER_ORGANIZATION.

---

### Tạo hoặc mở BOOKING_STAFF_CUSTOMER

POST /api/chat/rooms/booking-staff-customer

Request:

{
  "bookingId": 10
}

Response:

{
  "roomId": 4,
  "roomKey": "BOOKING_STAFF_CUSTOMER:10",
  "roomType": "BOOKING_STAFF_CUSTOMER",
  "providerId": 4,
  "bookingId": 10,
  "customerId": 5,
  "staffUserId": 16,
  "roomName": "Tắm thú cưng - Gói cơ bản",
  "status": "ACTIVE",
  "lastMessageAt": "2026-07-01T07:09:30"
}

Chỉ cho SERVICE_PROVIDER_ORGANIZATION.

Nếu provider là SERVICE_PROVIDER_INDIVIDUAL thì không tạo phòng này.

---

### Lấy danh sách phòng của người dùng

GET /api/chat/rooms/my?userId=5

Response:

[
  {
    "roomId": 1,
    "roomType": "STORE_CUSTOMER",
    "roomName": "Pet Shop",
    "avatarUrl": null,
    "lastMessage": "Xin chào",
    "lastMessageAt": "2026-07-01T07:09:30",
    "unreadCount": 2
  }
]

Dùng để hiển thị sidebar danh sách cuộc trò chuyện.

---

# 12. REST API tin nhắn

Thiết kế theo hướng RESTful:

Room chứa Messages.

---

## 12.1 Gửi tin nhắn

POST /api/chat/rooms/{roomId}/messages

Ví dụ:

POST /api/chat/rooms/1/messages

Request:

{
  "senderId": 5,
  "messageType": "TEXT",
  "content": "Xin chào, tôi muốn hỏi về dịch vụ này"
}

Response:

{
  "messageId": 1,
  "roomId": 1,
  "senderId": 5,
  "senderRole": "CUSTOMER",
  "senderName": "hihi",
  "senderAvatar": "/uploads/customers/avatars/customer_5_avatar.jpg",
  "messageType": "TEXT",
  "content": "Xin chào, tôi muốn hỏi về dịch vụ này",
  "moderationStatus": "APPROVED",
  "isDeleted": false,
  "createdAt": "2026-07-02T19:30:00",
  "attachments": []
}

Backend xử lý:

1. Kiểm tra room tồn tại.
2. Kiểm tra room đang ACTIVE.
3. Kiểm tra sender là thành viên active của room.
4. Nếu room là BOOKING_STAFF_CUSTOMER thì gọi Booking Service kiểm tra quyền chat.
5. Nếu booking COMPLETED, CANCELLED, REJECTED thì không cho gửi tin.
6. Lưu message.
7. Cập nhật lastMessageAt.
8. Trả response.

---

## 12.2 Lấy lịch sử tin nhắn

GET /api/chat/rooms/{roomId}/messages?userId=5

Ví dụ:

GET /api/chat/rooms/1/messages?userId=5

Response:

[
  {
    "messageId": 1,
    "roomId": 1,
    "senderId": 14,
    "senderRole": "OWNER",
    "senderName": "Tan Kiet Nguyen",
    "senderAvatar": "https://lh3.googleusercontent.com/...",
    "messageType": "TEXT",
    "content": "Chào bạn, shop có thể hỗ trợ gì?",
    "moderationStatus": "APPROVED",
    "isDeleted": false,
    "createdAt": "2026-07-02T19:30:00",
    "attachments": []
  },
  {
    "messageId": 2,
    "roomId": 1,
    "senderId": 5,
    "senderRole": "CUSTOMER",
    "senderName": "hihi",
    "senderAvatar": "/uploads/customers/avatars/customer_5_avatar.jpg",
    "messageType": "TEXT",
    "content": "Em muốn hỏi về dịch vụ tắm thú cưng",
    "moderationStatus": "APPROVED",
    "isDeleted": false,
    "createdAt": "2026-07-02T19:31:00",
    "attachments": []
  }
]

Backend xử lý:

1. Kiểm tra user là thành viên active của phòng.
2. Lấy danh sách message theo roomId.
3. Không trả message đã xóa cứng.
4. Với message bị thu hồi, có thể trả content null hoặc “Tin nhắn đã được thu hồi”.
5. Trả kèm thông tin sender và attachment.

---

## 12.3 Upload ảnh tin nhắn

POST /api/chat/rooms/{roomId}/messages/images

Ví dụ:

POST /api/chat/rooms/1/messages/images

multipart/form-data:

- senderId: 5
- files: image1.jpg
- files: image2.png

Response:

{
  "messageId": 3,
  "roomId": 1,
  "senderId": 5,
  "senderRole": "CUSTOMER",
  "senderName": "hihi",
  "senderAvatar": "/uploads/customers/avatars/customer_5_avatar.jpg",
  "messageType": "IMAGE",
  "content": null,
  "moderationStatus": "APPROVED",
  "isDeleted": false,
  "createdAt": "2026-07-02T19:35:00",
  "attachments": [
    {
      "attachmentId": 1,
      "fileUrl": "/uploads/chat/images/abc.jpg",
      "fileType": "image/jpeg",
      "fileName": "abc.jpg",
      "fileSize": 123456
    }
  ]
}

Backend xử lý:

1. Kiểm tra room tồn tại.
2. Kiểm tra sender là thành viên active.
3. Kiểm tra quyền gửi.
4. Kiểm tra file là ảnh.
5. Lưu ảnh vào thư mục upload của Chat Service.
6. Tạo message loại IMAGE.
7. Tạo message_attachments.
8. Cập nhật lastMessageAt.
9. Trả response.

---

## 12.4 Đánh dấu phòng đã đọc

POST /api/chat/rooms/{roomId}/read

Ví dụ:

POST /api/chat/rooms/1/read

Request:

{
  "userId": 5
}

Response:

{
  "success": true,
  "message": "Đã đánh dấu phòng là đã đọc"
}

Backend xử lý:

1. Kiểm tra user là thành viên active của phòng.
2. Lấy tất cả message trong phòng.
3. Bỏ qua message do chính user gửi.
4. Với các message chưa có trong message_reads thì thêm mới.
5. Sau đó unreadCount của phòng sẽ về 0.

---

## 12.5 Thu hồi tin nhắn

DELETE /api/chat/messages/{messageId}

Ví dụ:

DELETE /api/chat/messages/1?userId=5

Response:

{
  "success": true,
  "message": "Đã thu hồi tin nhắn"
}

Backend xử lý:

1. Kiểm tra message tồn tại.
2. Kiểm tra user chính là sender của message.
3. Set isDeleted = true.
4. Không xóa cứng message.
5. Vẫn giữ lịch sử để phục vụ moderation/audit.

---

# 13. Quy tắc gửi tin nhắn

Trước khi lưu message, Chat Service phải kiểm tra:

1. Room tồn tại.
2. Room status là ACTIVE.
3. Sender là thành viên active của room.
4. Nếu là BOOKING_STAFF_CUSTOMER thì gọi Booking Service kiểm tra quyền chat.
5. Nếu booking đã COMPLETED, CANCELLED, REJECTED thì không cho gửi.
6. Message TEXT không được rỗng.
7. Message IMAGE phải có ít nhất một ảnh.
8. Chat Service gọi Moderation Service trước khi lưu tin nhắn.
9. Nếu Moderation Service trả về allowed = false thì:
   - Không lưu message vào DB.
   - Gửi event lỗi moderation về client qua WebSocket.
   - Trạng thái quyết định có thể là BLOCKED hoặc REVIEW_REQUIRED.
10. Nếu decision = FLAGGED thì vẫn lưu message nhưng đặt moderationStatus = FLAGGED.
11. Nếu decision = SAFE thì lưu message với moderationStatus = APPROVED.

---

# 14. Quy tắc xem lịch sử

User được xem lịch sử nếu:

- Là thành viên của phòng.
- Hoặc từng là thành viên nhưng phòng cho phép xem lịch sử cũ.

Giai đoạn đầu:

- Chỉ cho thành viên active xem.

Sau này có thể mở rộng:

- Nhân viên nghỉ việc vẫn xem được lịch sử riêng.
- Admin có quyền xem khi xử lý khiếu nại.

---

# 15. Unread Count

Unread count được tính dựa trên:

- messages trong room
- senderId khác userId
- message chưa có bản ghi trong message_reads
- isDeleted = false

Dùng cho API:

GET /api/chat/rooms/my?userId=5

Mỗi room trả:

- lastMessage
- lastMessageAt
- unreadCount

---

# 16. WebSocket

Endpoint:

/ws-chat

Client gửi tin:

/app/chat.send

Client subscribe:

/topic/chat/rooms/{roomId}

Payload client gửi:

{
  "roomId": 1,
  "senderId": 5,
  "messageType": "TEXT",
  "content": "Xin chào"
}

Server xử lý:

1. Kiểm tra quyền gửi.
2. Kiểm tra thành viên phòng.
3. Kiểm tra phòng còn hoạt động.
4. Nếu là BOOKING_STAFF_CUSTOMER thì gọi Booking Service kiểm tra quyền chat.
5. Lưu Message.
6. Lưu Attachment nếu có.
7. Cập nhật lastMessageAt.
8. Broadcast tới toàn bộ thành viên trong room.

Server broadcast:

{
  "messageId": 1,
  "roomId": 1,
  "senderId": 5,
  "senderRole": "CUSTOMER",
  "senderName": "hihi",
  "senderAvatar": "/uploads/customers/avatars/customer_5_avatar.jpg",
  "messageType": "TEXT",
  "content": "Xin chào",
  "moderationStatus": "APPROVED",
  "isDeleted": false,
  "createdAt": "2026-07-02T19:30:00",
  "attachments": []
}

---

# 17. Luồng hoạt động chính

## 17.1 Khi cửa hàng được tạo

Nếu provider là SERVICE_PROVIDER_ORGANIZATION:

- Tạo INTERNAL_STORE.
- Thêm chủ cửa hàng vào phòng.

Nếu provider là SERVICE_PROVIDER_INDIVIDUAL:

- Không tạo INTERNAL_STORE.

---

## 17.2 Khi thêm nhân viên

Chỉ áp dụng cho SERVICE_PROVIDER_ORGANIZATION.

Hệ thống:

- Thêm nhân viên vào INTERNAL_STORE.
- Tạo OWNER_STAFF nếu chưa tồn tại.

---

## 17.3 Khi nhân viên nghỉ việc

Hệ thống:

- Không xóa phòng.
- Không xóa lịch sử.
- Set isActive = false trong chat_room_members.
- Có thể set leftAt.

---

## 17.4 Khi khách bấm Chat với cửa hàng

Hệ thống gọi:

POST /api/chat/rooms/store-customer

Nếu phòng chưa có:

- Tạo mới.

Nếu phòng đã có:

- Mở lại.

Áp dụng cho cả:

- ORGANIZATION
- INDIVIDUAL

---

## 17.5 Khi booking được phân công

Nếu provider là SERVICE_PROVIDER_ORGANIZATION:

- Tạo BOOKING_STAFF_CUSTOMER giữa customer và staff.

Nếu provider là SERVICE_PROVIDER_INDIVIDUAL:

- Không tạo BOOKING_STAFF_CUSTOMER.
- Customer dùng STORE_CUSTOMER để chat với owner.

---

## 17.6 Khi mở phòng chat

Frontend thực hiện:

1. Gọi REST lấy lịch sử:

GET /api/chat/rooms/{roomId}/messages?userId=5

2. Gọi API đánh dấu đã đọc:

POST /api/chat/rooms/{roomId}/read

3. Kết nối WebSocket:

/ws-chat

4. Subscribe room:

/topic/chat/rooms/{roomId}

---

## 17.7 Khi gửi tin

Frontend gửi WebSocket:

/app/chat.send

Backend:

1. Kiểm tra quyền.
2. Kiểm tra room.
3. Kiểm tra member.
4. Kiểm tra booking nếu cần.
5. Lưu DB.
6. Broadcast realtime.

REST API gửi tin vẫn tồn tại để test, fallback hoặc dùng trước khi WebSocket hoàn thiện:

POST /api/chat/rooms/{roomId}/messages

---

## 17.8 Khi booking kết thúc

Nếu booking có trạng thái:

- COMPLETED
- CANCELLED
- REJECTED

Thì:

- Không cho gửi tin mới trong BOOKING_STAFF_CUSTOMER.
- Vẫn cho xem lịch sử.

---

# 18. Luồng kiểm duyệt tin nhắn (hiện tại)

Luồng thực tế hiện nay như sau:

1. Client gửi tin qua REST hoặc WebSocket.
2. Chat Service kiểm tra room, thành viên, quyền chat và trạng thái booking.
3. Chat Service gọi Moderation Service với request gồm roomId, senderId, content và imageUrls.
4. Moderation Service gọi AI Moderation Service để scan text/image.
5. Moderation Service trả về:
   - allowed: true/false
   - decision: SAFE / FLAGGED / BLOCKED / REVIEW_REQUIRED
   - các score như toxicity, spam, hateSpeech, violence, adult content...
6. Chat Service xử lý kết quả:
   - Nếu allowed = false → ném exception, không lưu message, và gửi event moderation-error về client.
   - Nếu decision = FLAGGED → lưu message nhưng đặt moderationStatus = FLAGGED.
   - Nếu decision = SAFE → lưu message với moderationStatus = APPROVED.
7. Moderation Service lưu log kiểm duyệt và blocked content khi nội dung bị chặn.
8. Nếu gửi qua WebSocket, client nhận lỗi qua topic:
   /topic/chat/users/{senderId}/moderation-errors

Luồng tổng quát:

Chat Service
↓
Moderation Service
↓
AI Moderation Service
↓
Chat Service lưu message hoặc từ chối gửi

> Lưu ý: hiện tại, kiểm duyệt được thực hiện trước khi message được lưu. Nếu nội dung bị chặn thì message không được tạo; nếu là FLAGGED thì message vẫn được lưu với trạng thái FLAGGED.

---

# 19. Kiến trúc Controller đề xuất

## ChatRoomController

Base mapping:

/api/chat/rooms

Endpoints:

- POST /internal-store
- POST /store-customer
- POST /owner-staff
- POST /booking-staff-customer
- GET /my

## MessageController

Base mapping:

/api/chat

Endpoints:

- POST /rooms/{roomId}/messages
- GET /rooms/{roomId}/messages
- POST /rooms/{roomId}/messages/images
- POST /rooms/{roomId}/read
- DELETE /messages/{messageId}

---

# 20. Tiến độ hiện tại

Đã hoàn thành:

## Sprint 1: Room API

- Entity ChatRoom.
- Entity ChatRoomMember.
- Enum RoomType.
- Enum RoomStatus.
- Enum MemberRole.
- Repository.
- DTO tạo phòng.
- ChatRoomService.
- ChatRoomController.
- API tạo/mở INTERNAL_STORE.
- API tạo/mở STORE_CUSTOMER.
- API tạo/mở OWNER_STAFF.
- API tạo/mở BOOKING_STAFF_CUSTOMER.
- API danh sách phòng của user.
- Tích hợp Feign với Auth Service.
- Tích hợp Feign với Provider Service.
- Tích hợp Feign với Booking Service.

## Sprint 2: Message REST API cơ bản

Đã làm:

- Entity Message.
- Entity MessageAttachment.
- Entity MessageRead.
- Entity MessageReadId.
- DTO SendMessageRequest.
- DTO MessageResponse.
- DTO MessageAttachmentResponse.
- MessageRepository.
- MessageAttachmentRepository.
- MessageReadRepository.
- MessageService.
- MessageController.
- API gửi tin nhắn text.
- API lấy lịch sử tin nhắn.

Đã test ổn:

- POST /api/chat/messages/send
- GET /api/chat/messages/room/{roomId}?userId=...

Đã xử lý lỗi:

- Gateway route /api/chat/**.
- CHAT-SERVICE đăng ký Eureka.
- Lỗi senderId không phải thành viên phòng.
- Gửi tin bằng userId đúng trong chat_room_members.

---

# 21. Việc cần làm tiếp

Ưu tiên tiếp theo:

1. Sửa MessageController theo RESTful API mới:

- POST /api/chat/rooms/{roomId}/messages
- GET /api/chat/rooms/{roomId}/messages

2. Làm Mark Read API:

- POST /api/chat/rooms/{roomId}/read

3. Tính unreadCount cho:

- GET /api/chat/rooms/my

4. Làm Upload ảnh:

- POST /api/chat/rooms/{roomId}/messages/images

5. Làm thu hồi tin nhắn:

- DELETE /api/chat/messages/{messageId}

6. Sau đó mới làm WebSocket realtime:

- /ws-chat
- /app/chat.send
- /topic/chat/rooms/{roomId}

---

# 22. Nguyên tắc quan trọng

Chat Service phải tuân thủ:

- Không truy cập database service khác.
- Chỉ dùng chat_db.
- Dữ liệu ngoài lấy bằng OpenFeign hoặc REST API.
- Không tạo Foreign Key chéo database.
- Luôn kiểm tra thành viên phòng trước khi gửi/xem tin.
- Luôn kiểm tra trạng thái room.
- Luôn kiểm tra trạng thái booking với BOOKING_STAFF_CUSTOMER.
- Không xóa cứng message.
- Không xóa lịch sử chat.
- Có thiết kế sẵn để tích hợp AI Moderation.
- REST API dùng để test/fallback.
- WebSocket dùng cho realtime chính thức.
