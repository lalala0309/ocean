# Kiến trúc tổng thể hệ thống Ocean

## 1. Mục tiêu kiến trúc

Hệ thống Ocean được thiết kế theo mô hình microservices để tách riêng các chức năng nghiệp vụ như:

- xác thực người dùng
- quản lý dịch vụ
- quản lý nhà cung cấp
- đặt lịch/booking
- chat realtime
- review và khiếu nại
- kiểm duyệt nội dung bằng AI

Mục tiêu là giúp hệ thống dễ mở rộng, dễ bảo trì và có thể phát triển từng service riêng biệt mà không ảnh hưởng toàn bộ nền tảng.

---

## 2. Kiến trúc tổng thể

### 2.1 Thành phần chính

- Frontend: React + Vite
- API Gateway: trung tâm routing, auth và phân phối request
- Discovery Server: đăng ký và khám phá service
- Microservices: các service chuyên trách riêng
- Database: mỗi service có database riêng hoặc riêng vùng dữ liệu riêng
- AI Layer: gồm Moderation, Recommendation và Chatbot

### 2.2 Sơ đồ tổng quan

```mermaid
flowchart LR
    A[React / Vite Frontend] --> B[API Gateway]
    B --> C[Auth Service]
    B --> D[Service Service]
    B --> E[Provider Service]
    B --> F[Booking Service]
    B --> G[Chat Service]
    B --> H[Review Service]
    B --> I[Complaint Service]
    B --> J[Moderation Service]
    B --> K[Search Service]
    B --> L[Recommendation Service]
    B --> M[Map Service]
    B --> N[Chatbot Service]
    B --> O[Discovery Server]

    J --> P[AI Moderation Service]
    G --> Q[Chat DB]
    C --> R[Auth DB]
    D --> S[Service DB]
    E --> T[Provider DB]
    F --> U[Booking DB]
    H --> V[Review DB]
    I --> W[Complaint DB]
    J --> X[Moderation DB]
```

---

## 3. Thành phần hệ thống

### 3.1 Frontend

Frontend được xây dựng bằng React và Vite, đảm nhiệm các vai trò:

- giao diện người dùng
- giao diện nhà cung cấp
- giao diện admin
- trải nghiệm chat realtime
- hiển thị bản đồ và thông tin vị trí

Các công nghệ chính:

- React 19
- Vite
- React Router
- Tailwind CSS
- Axios
- WebSocket / STOMP
- OpenLayers
- Recharts
- Framer Motion

### 3.2 API Gateway

API Gateway là cửa ngõ duy nhất cho client truy cập hệ thống backend.

Vai trò:

- định tuyến request tới service phù hợp
- kiểm soát auth, JWT, role-based access
- tập trung logging và bảo mật
- dễ dàng mở rộng khi có thêm service mới

### 3.3 Discovery Server với Eureka

Discovery Server được triển khai bằng Eureka để các service đăng ký và trao đổi vị trí với nhau.

Vai trò chính:

- mỗi microservice đăng ký với Eureka khi khởi động
- gateway và service khác có thể gọi nhau bằng tên service thay vì địa chỉ cứng
- tăng tính linh hoạt khi scale up / scale down instance

Mô hình hoạt động:

```mermaid
flowchart TD
    A[API Gateway] --> B[Eureka Server]
    C[Auth Service] --> B
    D[Service Service] --> B
    E[Provider Service] --> B
    F[Booking Service] --> B
    G[Chat Service] --> B
    H[Moderation Service] --> B

    B --> A
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G
    B --> H
```

### 3.4 Spring Cloud và OpenFeign

Hệ thống sử dụng Spring Cloud để kết nối các service một cách thống nhất.

Các công nghệ chính:

- Spring Cloud Gateway: triển khai API Gateway
- Spring Cloud Netflix Eureka: service discovery
- OpenFeign: gọi API nội bộ giữa các service dễ dàng hơn

Lợi ích:

- giảm việc viết client HTTP thủ công
- service có thể gọi service khác bằng interface định nghĩa sẵn
- dễ tích hợp với auth, booking, provider, moderation

Ví dụ luồng:

```mermaid
sequenceDiagram
    participant ServiceA as Chat Service
    participant Feign as OpenFeign Client
    participant ServiceB as Booking Service

    ServiceA->>Feign: Gọi interface bookingClient
    Feign->>ServiceB: HTTP request nội bộ
    ServiceB-->>Feign: Trả kết quả
    Feign-->>ServiceA: Trả object DTO
```

### 3.5 JWT và xác thực

JWT được dùng để xác thực request giữa client và backend.

Luồng xác thực:

1. Client đăng nhập qua Auth Service
2. Auth Service trả về JWT
3. JWT được gửi trong header Authorization cho các request tiếp theo
4. Gateway hoặc service kiểm tra token trước khi cho phép truy cập

```mermaid
sequenceDiagram
    participant Client as Frontend
    participant Gateway as API Gateway
    participant Auth as Auth Service
    participant Service as Service khác

    Client->>Auth: POST login
    Auth-->>Client: JWT
    Client->>Gateway: Request kèm Authorization Bearer JWT
    Gateway->>Auth: Xác thực token
    Auth-->>Gateway: Thông tin user + role
    Gateway->>Service: Forward request nếu hợp lệ
    Service-->>Gateway: Response nghiệp vụ
    Gateway-->>Client: Response
```

### 3.6 AI Layer trong kiến trúc

Hệ thống có ba nhóm AI riêng biệt, mỗi nhóm phục vụ một mục tiêu khác nhau:

1. AI Moderation
   - kiểm duyệt nội dung chat, review, complaint
   - trả về quyết định SAFE / FLAGGED / BLOCKED / REVIEW_REQUIRED
   - nằm giữa các service nghiệp vụ và lớp AI safety

2. AI Recommendation
   - gợi ý dịch vụ phù hợp cho người dùng dựa trên hành vi, lịch sử booking, favorites, đánh giá và dữ liệu dịch vụ
   - thường được triển khai qua Recommendation Service
   - đóng vai trò hỗ trợ trải nghiệm người dùng và tăng conversion

3. AI Chatbot
   - trợ lý ảo cho khách hàng hoặc nhà cung cấp
   - có thể trả lời câu hỏi, hướng dẫn thao tác, hỗ trợ đặt lịch hoặc chuyển tiếp sang chat người thật
   - triển khai qua Chatbot Service và có thể tích hợp với Chat Service

```mermaid
flowchart LR
    A[Frontend] --> B[API Gateway]
    B --> C[Chat Service]
    B --> D[Recommendation Service]
    B --> E[Chatbot Service]
    B --> F[Moderation Service]

    C --> F
    D --> G[Service DB / Booking DB / User Behavior]
    E --> H[LLM / NLP Engine]
    E --> C
    F --> I[AI Moderation Service]
```

Vai trò theo kiến trúc:

- Recommendation Service nằm ở lớp business intelligence / personalization
- Chatbot Service nằm ở lớp conversational AI
- Moderation Service nằm ở lớp safety và content governance
- Ba service này đều có thể gọi chung một nền tảng AI hoặc mô hình riêng, nhưng được tách ra để dễ mở rộng và quản trị riêng

### 3.7 Sơ đồ tích hợp công nghệ chính

```mermaid
flowchart TB
    subgraph Client[Client Layer]
        A[React Frontend]
    end

    subgraph Edge[Edge / Gateway]
        B[Spring Cloud Gateway]
        C[JWT Auth Filter]
    end

    subgraph Discovery[Service Discovery]
        D[Eureka Server]
    end

    subgraph Services[Microservices]
        E[Auth Service]
        F[Service Service]
        G[Provider Service]
        H[Booking Service]
        I[Chat Service]
        J[Review Service]
        K[Complaint Service]
        L[Moderation Service]
        M2[Recommendation Service]
        M3[Chatbot Service]
    end

    subgraph Data[Databases]
        M[Auth DB]
        N[Service DB]
        O[Provider DB]
        P[Booking DB]
        Q[Chat DB]
        R[Review DB]
        S[Complaint DB]
        T[Moderation DB]
    end

    subgraph AI[AI Layer]
        U[AI Moderation Service]
    end

    A --> B
    B --> C
    B --> D
    E --> D
    F --> D
    G --> D
    H --> D
    I --> D
    J --> D
    K --> D
    L --> D

    B --> E
    B --> F
    B --> G
    B --> H
    B --> I
    B --> J
    B --> K
    B --> L
    B --> M2
    B --> M3

    E --> M
    F --> N
    G --> O
    H --> P
    I --> Q
    J --> R
    K --> S
    L --> T
    M2 --> N
    M2 --> P
    M3 --> Q
    M3 --> H

    I --> L
    J --> L
    K --> L
    L --> U
    M2 --> U
    M3 --> U
```

### 3.8 Microservices

Các service chính gồm:

- Auth Service: đăng nhập, đăng ký, JWT, OAuth
- Service Service: quản lý dịch vụ
- Provider Service: quản lý nhà cung cấp và nhân viên
- Booking Service: quản lý đặt lịch, trạng thái booking
- Chat Service: chat realtime giữa customer, provider và staff
- Review Service: đánh giá dịch vụ
- Complaint Service: khiếu nại và xử lý complaint
- Moderation Service: kiểm duyệt nội dung (review, chat, complaint)
- Search Service: tìm kiếm dịch vụ
- Recommendation Service: gợi ý dịch vụ
- Map Service: xử lý dữ liệu bản đồ và vị trí
- Chatbot Service: hỗ trợ AI chatbot

### 3.9 Hệ quản trị cơ sở dữ liệu theo service

Mỗi service có thể sử dụng một hệ quản trị dữ liệu phù hợp với nhu cầu nghiệp vụ, trong dự án hiện tại chủ yếu là MySQL và các cấu trúc dữ liệu riêng theo từng domain.

- Auth Service: sử dụng MySQL để lưu user, role, token metadata, hồ sơ đăng nhập
- Service Service: sử dụng MySQL để lưu thông tin dịch vụ, gói dịch vụ, danh mục
- Provider Service: sử dụng MySQL để lưu nhà cung cấp, nhân viên, thông tin cửa hàng
- Booking Service: sử dụng MySQL để lưu booking, trạng thái, lịch hẹn, thông tin khách hàng và nhà cung cấp
- Chat Service: sử dụng MySQL để lưu phòng chat, thành viên phòng, tin nhắn, attachment, read status
- Review Service: sử dụng MySQL để lưu đánh giá, phản hồi đánh giá, moderation score
- Complaint Service: sử dụng MySQL để lưu khiếu nại, trạng thái xử lý, lịch sử phản hồi
- Moderation Service: sử dụng MySQL để lưu log kiểm duyệt, nội dung bị chặn, kết quả AI scan
- Search Service: có thể dùng MySQL hoặc bộ index/search riêng tùy cách triển khai
- Recommendation Service: có thể dùng MySQL kết hợp dữ liệu biểu diễn hành vi người dùng và gợi ý
- Map Service: có thể dùng MySQL hoặc dữ liệu địa lý/geo index tùy yêu cầu
- Chatbot Service: có thể dùng MySQL cho dữ liệu hội thoại và cấu hình bot, hoặc lưu ở hệ thống vector/LLM phụ trợ nếu mở rộng

Mục đích của việc phân tách DB theo service:

- tránh phụ thuộc chéo giữa các domain
- tăng tính độc lập và dễ mở rộng
- giúp mỗi service có thể tối ưu cấu hình lưu trữ riêng

---

## 4. Mô hình dữ liệu

Hệ thống áp dụng mô hình dữ liệu phân tán theo service.

### Nguyên tắc chính

- mỗi service có database riêng
- không sử dụng foreign key chéo database giữa service khác nhau
- dữ liệu liên quan giữa service được trao đổi qua REST API hoặc OpenFeign

### Ví dụ

- Auth Service quản lý user và token
- Provider Service quản lý cửa hàng và nhân viên
- Booking Service quản lý booking
- Chat Service chỉ lưu chat_room, message và member trong database riêng của mình

---

## 5. Luồng hoạt động từ Frontend đến backend

### 5.1 Luồng đăng nhập

```mermaid
sequenceDiagram
    participant User as Người dùng
    participant FE as Frontend
    participant GW as API Gateway
    participant Auth as Auth Service
    participant DB as Auth DB

    User->>FE: Nhập email/password
    FE->>GW: POST /api/auth/login
    GW->>Auth: Gửi request xác thực
    Auth->>DB: Kiểm tra tài khoản
    DB-->>Auth: Trả về user + role
    Auth-->>GW: Trả JWT
    GW-->>FE: Trả token và thông tin user
    FE-->>User: Hiển thị dashboard / home
```

### 5.2 Luồng tìm kiếm dịch vụ

```mermaid
sequenceDiagram
    participant User as Người dùng
    participant FE as Frontend
    participant GW as API Gateway
    participant Search as Search Service
    participant Service as Service Service
    participant DB as Service DB

    User->>FE: Tìm kiếm dịch vụ
    FE->>GW: GET /api/search?q=...
    GW->>Search: Forward request
    Search->>Service: Gọi service liên quan
    Service->>DB: Truy vấn dữ liệu dịch vụ
    DB-->>Service: Danh sách dịch vụ
    Service-->>Search: Kết quả
    Search-->>GW: Kết quả đã xử lý
    GW-->>FE: Trả dữ liệu UI
    FE-->>User: Hiển thị kết quả
```

### 5.3 Luồng đặt dịch vụ và booking

```mermaid
sequenceDiagram
    participant User as Người dùng
    participant FE as Frontend
    participant GW as API Gateway
    participant Booking as Booking Service
    participant Provider as Provider Service
    participant DB as Booking DB

    User->>FE: Chọn dịch vụ và đặt lịch
    FE->>GW: POST /api/bookings
    GW->>Booking: Forward request
    Booking->>Provider: Kiểm tra provider / nhân viên
    Provider-->>Booking: Thông tin cửa hàng
    Booking->>DB: Lưu booking
    DB-->>Booking: Booking created
    Booking-->>GW: Trả kết quả
    GW-->>FE: Trả thông tin booking
    FE-->>User: Hiển thị xác nhận đơn
```

### 5.4 Luồng chat realtime và kiểm duyệt AI

```mermaid
sequenceDiagram
    participant User as Người dùng
    participant FE as Frontend
    participant GW as API Gateway
    participant Chat as Chat Service
    participant Mod as Moderation Service
    participant AI as AI Moderation Service
    participant DB as Chat DB

    User->>FE: Gửi tin nhắn
    FE->>GW: WebSocket / REST tới chat
    GW->>Chat: Forward message
    Chat->>Mod: Gửi nội dung để kiểm duyệt
    Mod->>AI: Scan text/image
    AI-->>Mod: Kết quả SAFE / FLAGGED / BLOCKED
    Mod-->>Chat: Trả quyết định moderation
    Chat->>DB: Lưu message nếu được phép
    DB-->>Chat: Lưu thành công
    Chat-->>FE: Broadcast tin nhắn realtime
    FE-->>User: Hiển thị tin nhắn
```

---

## 6. Luồng nghiệp vụ chính

### 6.1 Luồng người dùng

1. Người dùng mở frontend
2. Frontend gọi API Gateway
3. Gateway chuyển request tới Auth Service hoặc các service phù hợp
4. Dữ liệu được lưu trong database riêng của từng service
5. Frontend nhận kết quả và render giao diện

### 6.2 Luồng nhà cung cấp

1. Nhà cung cấp đăng nhập
2. Provider Service quản lý profile, dịch vụ và nhân viên
3. Booking Service nhận booking từ người dùng
4. Chat Service cho phép trao đổi với khách hàng
5. Review/Complaint Service ghi nhận phản hồi và khiếu nại

### 6.3 Luồng admin

1. Admin đăng nhập qua Auth Service
2. Admin truy cập các dashboard và quản lý dữ liệu từ nhiều service
3. Admin có thể xem complaint, moderation log, user và service status

---

## 7. Điểm mạnh của kiến trúc hiện tại

- tách rõ trách nhiệm giữa các service
- dễ mở rộng chức năng mới
- có thể phát triển frontend và backend độc lập
- hỗ trợ realtime chat thông qua WebSocket
- tích hợp AI moderation để kiểm duyệt nội dung
- dễ triển khai theo từng module riêng

---

## 8. Hạn chế và hướng phát triển

### Hạn chế

- việc quản lý giao tiếp giữa nhiều service cần rõ ràng hơn
- cần có chiến lược tracing/logging tập trung
- cần tăng cường monitoring và observability
- cần chuẩn hóa API contract giữa các service

### Hướng phát triển

- thêm CI/CD cho từng service
- triển khai Kubernetes / Docker Compose production chuẩn
- tăng cường auth và authorization theo role
- tích hợp message broker cho async communication
- thêm centralized logging và monitoring

---

## 9. Kết luận

Hệ thống Ocean đang được xây dựng theo kiến trúc microservices với frontend React, gateway trung tâm, các service riêng biệt, database phân tách và tích hợp AI moderation. Kiến trúc này phù hợp với mô hình nền tảng dịch vụ hiện đại, có thể mở rộng theo hướng tăng số lượng service, người dùng và tính năng mới.
