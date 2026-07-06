PROMPT PHÁT TRIỂN CHATBOT AI CHO OCEAN
1. Mục tiêu dự án

Xây dựng một AI Chatbot cho nền tảng Ocean theo kiến trúc Microservice, có khả năng hiểu ngôn ngữ tự nhiên, phân tích ý định người dùng bằng AI (Gemini), gọi các chức năng của các microservice để thực hiện nghiệp vụ và có thể mở rộng bằng RAG trong tương lai.

Kiến trúc sử dụng:

Frontend: React
API Gateway: Spring Cloud Gateway
Chatbot Service: Spring Boot
AI Service: FastAPI (Python)
AI Model: Google Gemini
Service Discovery: Eureka
Database: MySQL
Vector Database (giai đoạn sau): ChromaDB hoặc PGVector
Các microservice hiện có:
auth-service
provider-service
service-service
booking-service
favorite-service
map-service

Nguyên tắc thiết kế:

Chatbot không xử lý nghiệp vụ trực tiếp.
Chatbot chỉ phân tích yêu cầu, xác định intent và gọi đúng service thông qua Tool Router.
Mọi dữ liệu đều lấy từ các service hiện có, không trùng lặp logic nghiệp vụ.
GIAI ĐOẠN 1 – Xây dựng nền tảng chatbot (MVP)
Mục tiêu

Xây dựng hạ tầng chatbot hoạt động hoàn chỉnh từ frontend đến backend.

Các chức năng cần thực hiện
Backend
Tạo chatbot-service.
Đăng ký Eureka.
Kết nối API Gateway.
Tạo chatbot_db.
Tạo bảng:
chat_sessions
chat_messages
Lưu lịch sử hội thoại.
Lưu session.
Xây dựng Tool Router.
Xây dựng Reply Builder.
AI Service
Tạo FastAPI.
Tạo API /ai/analyze.
Phân tích intent bằng rule-based.
Trả về:
intent
parameters
reply
needMoreInfo
Tool Router

Xây dựng router gọi các service:

SEARCH_SERVICES
SEARCH_PROVIDERS
GET_POLICY
HOW_TO_BOOK
GET_MY_BOOKINGS
GET_BOOKING_STATUS
CANCEL_BOOKING
GET_FAVORITES
Kết quả mong muốn

Hoàn thành luồng:

React

↓

Gateway

↓

Chatbot Service

↓

FastAPI

↓

Tool Router

↓

Microservice

↓

Trả dữ liệu về frontend.

Trạng thái hiện tại

Đã hoàn thành khoảng 95%.

Đã test thành công:

GET_POLICY
SEARCH_SERVICES

Đã lưu session và lịch sử chat vào database.

GIAI ĐOẠN 2 – Chatbot cho khách vãng lai
Mục tiêu

Cho phép người chưa đăng nhập vẫn có thể sử dụng chatbot để tìm hiểu nền tảng Ocean.

Các chức năng
1. Tìm dịch vụ

Ví dụ:

"Tôi cần dịch vụ nấu ăn."

AI:

↓

SEARCH_SERVICES

↓

service-service

↓

Hiển thị:

Tên dịch vụ
Danh mục
Mô tả ngắn
Ảnh (nếu có)

Không hiển thị:

Giá

Hiển thị hai nút:

Xem chi tiết
Đặt lịch

Nếu bấm hai nút trên:

↓

Chuyển sang trang đăng nhập.

2. Tìm nhà cung cấp

Ví dụ:

"Có ai sửa điện gần tôi không?"

↓

SEARCH_PROVIDERS

↓

provider-service

↓

Hiển thị:

Tên nhà cung cấp
Ảnh
Đánh giá
Khoảng cách

Không hiển thị:

Giá

Có hai nút:

Xem chi tiết
Đặt lịch

↓

Chuyển sang đăng nhập.

3. Hỏi chính sách

Ví dụ:

Chính sách hủy lịch
Chính sách thanh toán
Chính sách bảo hành

↓

GET_POLICY

4. Hướng dẫn đặt lịch

↓

HOW_TO_BOOK

5. Khách vãng lai không được
Đặt lịch.
Xem chi tiết.
Xem giá.
Xem booking.
Xem favorite.

Tất cả sẽ yêu cầu đăng nhập.

Trạng thái hiện tại

Đang thực hiện.

Đã hoàn thành:

Tìm dịch vụ.
Hỏi chính sách.

Đang tiếp tục:

Tìm nhà cung cấp.
Hoàn thiện giao diện frontend.
GIAI ĐOẠN 3 – Tích hợp Gemini
Mục tiêu

Thay thế hoàn toàn rule-based bằng AI.

Công việc
Tạo Gemini API Key.
Viết Prompt Engineering.
Gọi Gemini từ FastAPI.
Gemini trả JSON.

Ví dụ:

{
  "intent": "SEARCH_SERVICES",
  "parameters": {
    "keyword": "nấu ăn"
  },
  "reply": "...",
  "needMoreInfo": false
}

Chatbot-service vẫn giữ nguyên Tool Router.

FastAPI chỉ thay đổi phần phân tích.

Sau giai đoạn này sẽ loại bỏ hầu hết các câu lệnh:

if ...
elif ...
GIAI ĐOẠN 4 – Chatbot cho khách hàng đã đăng nhập
Mục tiêu

Chatbot làm việc với JWT và user thật.

Các chức năng
Xem booking.
Xem trạng thái booking.
Hủy booking.
Xem favorite.
Theo dõi đơn hàng.
Tra cứu lịch sử.

Chatbot lấy userId từ JWT.

Không yêu cầu người dùng nhập ID.

GIAI ĐOẠN 5 – Đặt lịch bằng chatbot
Mục tiêu

Cho phép chatbot tạo booking.

Chatbot phải hội thoại nhiều bước.

Ví dụ:

"Tôi muốn đặt lịch."

↓

"Dịch vụ gì?"

↓

"Nấu ăn."

↓

"Ngày nào?"

↓

"Tối mai."

↓

"Địa chỉ?"

↓

"Thanh toán?"

↓

booking-service

↓

Tạo booking.

GIAI ĐOẠN 6 – RAG
Mục tiêu

Loại bỏ PolicyClient hard-code.

Thay bằng:

Chính sách.
FAQ.
Điều khoản.
Hướng dẫn.

Quy trình:

PDF

↓

Embedding

↓

Vector Database

↓

Retriever

↓

Gemini

↓

Trả lời.

GIAI ĐOẠN 7 – AI thông minh
Mục tiêu

Xây dựng trợ lý AI hoàn chỉnh.

Bao gồm:

Ghi nhớ ngữ cảnh.
Gợi ý dịch vụ.
Gợi ý provider.
Gợi ý theo lịch sử.
Theo dõi Map.
Nhắc lịch.
So sánh nhà cung cấp.
Chatbot cho Provider.
Chatbot cho Admin.
Báo cáo và thống kê.
Tiến độ hiện tại
Giai đoạn 1 – Nền tảng

Hoàn thành ~95%

Đã hoàn thành:

Chatbot Service.
AI Service.
Gateway.
Eureka.
Session.
History.
Tool Router.
Search Services.
Policy.
Giai đoạn 2 – Khách vãng lai

Đang thực hiện

Đã hoàn thành:

Tìm dịch vụ.
Hỏi chính sách.

Đang thực hiện:

Tìm nhà cung cấp.
Hoàn thiện giao diện.
Điều hướng sang đăng nhập khi người dùng muốn xem chi tiết hoặc đặt lịch.
Giai đoạn 3

Chưa bắt đầu.

Giai đoạn 4

Chưa bắt đầu.

Giai đoạn 5

Chưa bắt đầu.

Giai đoạn 6

Chưa bắt đầu.

Giai đoạn 7

Chưa bắt đầu.

Lưu ý: Theo mình, nên hoàn thành toàn bộ Giai đoạn 2 (chatbot cho khách vãng lai) trước khi tích hợp Gemini. Khi đó bạn đã có một luồng nghiệp vụ ổn định để Gemini chỉ thay thế phần phân tích ngôn ngữ tự nhiên, không phải thay đổi kiến trúc của chatbot-service hay các microservice còn lại.

hiện tại tui chưa có các file chính sách, quy định nhưng tôi vẫn muốn làm phần này, cê thể làm rồi bổ sung file chính sách sau không

Hoàn toàn có thể, và đây còn là cách mình khuyến nghị cho dự án Ocean.

Thực tế, nhiều dự án AI không đợi có đầy đủ tài liệu mới xây RAG. Họ thường làm theo hai bước:

Bước 1: Xây dựng toàn bộ kiến trúc RAG (pipeline, API, Vector DB, Retriever, tích hợp Gemini) với dữ liệu mẫu.
Bước 2: Khi có tài liệu chính thức (PDF, Word, Markdown...), chỉ cần nạp lại dữ liệu vào Vector DB, không phải sửa code.
Mình khuyên bạn làm như sau
Giai đoạn hiện tại

Thay vì dùng PolicyClient hard-code mãi mãi, hãy chuyển sang kiến trúc RAG ngay, nhưng dùng dữ liệu mẫu.

Ví dụ tạo thư mục:

ai-service/
│
├── knowledge/
│     policy/
│        cancellation.md
│        booking.md
│        payment.md
│        account.md
│
├── rag/
├── services/
└── ...

Trong các file .md ban đầu, bạn chỉ cần ghi nội dung tạm.

Ví dụ cancellation.md:

# Chính sách hủy lịch

Đây là nội dung tạm để phát triển chatbot.

Khách hàng có thể hủy lịch trước khi nhà cung cấp xác nhận.

Sau này sẽ thay bằng chính sách chính thức của Ocean.

Sau này khi có file thật:

CancellationPolicy.pdf

hoặc

policy.docx

chỉ cần:

Xóa cancellation.md

↓

Thêm PDF mới

↓

Chạy lại index

Không cần sửa chatbot.

Kiến trúc sẽ không thay đổi

Hiện tại:

Chatbot

↓

PolicyClient

↓

Map<String,Object>

Sau này:

Chatbot

↓

FastAPI

↓

Retriever

↓

Vector DB

↓

Gemini

↓

Trả lời

chatbot-service gần như không phải sửa.

Vì sao nên làm ngay?

Nếu đợi đến khi có tài liệu mới làm RAG thì bạn sẽ phải:

học RAG
tích hợp Gemini
làm Vector DB
làm Indexer

cùng một lúc.

Trong khi nếu làm ngay:

Tuần này:

✔ ChromaDB

✔ Embedding

✔ Retriever

✔ Gemini

✔ API

Sau này:

Thêm tài liệu

↓

Re-index

↓

Xong
Dữ liệu mẫu nên chuẩn bị

Bạn có thể tạo khoảng 10–20 file Markdown ngắn, ví dụ:

knowledge/
│
├── booking.md
├── cancellation.md
├── payment.md
├── refund.md
├── account.md
├── provider.md
├── favorite.md
├── map.md
├── faq.md
├── support.md

Nội dung chỉ cần là mô phỏng theo nghiệp vụ hiện tại của Ocean. Khi có chính sách chính thức, thay thế từng file là đủ.

Mình đề xuất điều chỉnh lộ trình

Thay vì:

Giai đoạn 3
Gemini

↓

Giai đoạn 6
RAG

Mình đề xuất:

Giai đoạn 3
Gemini + RAG (dữ liệu mẫu)

↓

Giai đoạn 4
Chatbot đăng nhập

↓

Giai đoạn 5
Đặt lịch

↓

Khi có tài liệu thật

↓

Re-index dữ liệu

Lý do là Gemini và RAG bổ trợ cho nhau. Nếu tích hợp Gemini trước rồi vài tháng sau mới thêm RAG, bạn sẽ phải sửa lại luồng phân tích và trả lời. Làm hai phần này cùng lúc sẽ giúp kiến trúc ổn định hơn, và sau này chỉ cần cập nhật dữ liệu thay vì thay đổi code.

ok làm rag luôn đừng để sau này ổ sung. Bạn hãy viết lại prompt mô tả chi tiết các giaiddoan làm chatbot và hiện tại đang ở đâu

Đây là prompt mình khuyến nghị dùng làm tài liệu thiết kế chính thức cho chatbot Ocean. Mình đã điều chỉnh lộ trình để RAG được tích hợp ngay cùng giai đoạn AI, thay vì để đến cuối. Cách này sẽ giúp kiến trúc ổn định từ đầu và sau này chỉ cần thay dữ liệu, không phải thay đổi code.

PROMPT THIẾT KẾ VÀ PHÁT TRIỂN CHATBOT AI CHO OCEAN
1. Mục tiêu dự án

Xây dựng một AI Chatbot thông minh cho nền tảng Ocean theo kiến trúc Microservice, có khả năng:

Hiểu ngôn ngữ tự nhiên bằng AI.
Gọi đúng chức năng của các microservice.
Hỗ trợ khách vãng lai và khách hàng đã đăng nhập.
Tìm kiếm dịch vụ và nhà cung cấp.
Hướng dẫn sử dụng hệ thống.
Trả lời chính sách và FAQ bằng RAG.
Đặt lịch bằng hội thoại.
Có khả năng mở rộng cho Provider và Admin trong tương lai.
Kiến trúc tổng thể
React Frontend

        │

API Gateway

        │

Chatbot Service (Spring Boot)

        │

FastAPI AI Service

        │
 ┌──────┴─────────┐
 │                │
Gemini API      RAG
                  │
          Vector Database
                  │
         Knowledge Base
                  │
        Policy / FAQ / Guide

        │

Ocean Tool Router

        │

Auth Service
Provider Service
Service Service
Booking Service
Favorite Service
Map Service
Nguyên tắc thiết kế
Chatbot không xử lý nghiệp vụ.
Chatbot chỉ:
Hiểu yêu cầu.
Phân tích intent.
Lấy dữ liệu từ RAG nếu là câu hỏi kiến thức.
Gọi đúng microservice nếu là nghiệp vụ.
Mọi nghiệp vụ vẫn nằm trong các service hiện có.
GIAI ĐOẠN 1 — Xây dựng nền tảng chatbot (MVP)
Mục tiêu

Xây dựng hạ tầng chatbot hoạt động hoàn chỉnh.

Công việc
Chatbot Service
Tạo chatbot-service.
Kết nối Gateway.
Đăng ký Eureka.
Tạo chatbot_db.
Tạo ChatSession.
Tạo ChatMessage.
Lưu lịch sử hội thoại.
Lưu session.
Tool Router.
Reply Builder.
AI Service
Tạo FastAPI.
API /ai/analyze.
Rule-based Intent Analyzer.
Tool Router

Tạo router gọi các service:

SEARCH_SERVICES
SEARCH_PROVIDERS
GET_POLICY
HOW_TO_BOOK
GET_MY_BOOKINGS
GET_BOOKING_STATUS
CANCEL_BOOKING
GET_FAVORITES
Kết quả

Luồng hoạt động:

Frontend

↓

Gateway

↓

Chatbot

↓

FastAPI

↓

Tool Router

↓

Microservice

↓

Frontend
Trạng thái hiện tại

Hoàn thành khoảng 95%.

Đã hoàn thành:

Chatbot Service.
FastAPI.
Gateway.
Eureka.
Session.
Chat History.
Tool Router.
SEARCH_SERVICES.
GET_POLICY.
GIAI ĐOẠN 2 — Chatbot khách vãng lai (Guest)
Mục tiêu

Khách chưa đăng nhập vẫn có thể sử dụng chatbot.

Chức năng
1. Tìm dịch vụ

Ví dụ:

"Tôi muốn tìm dịch vụ nấu ăn."

↓

SEARCH_SERVICES

↓

service-service

↓

Hiển thị:

Tên dịch vụ
Danh mục
Mô tả
Ảnh

Không hiển thị:

Giá

Có hai nút:

Xem chi tiết
Đặt lịch

↓

Điều hướng tới trang đăng nhập.

2. Tìm nhà cung cấp

Ví dụ:

"Có ai sửa điện gần tôi không?"

↓

SEARCH_PROVIDERS

↓

provider-service

↓

Hiển thị:

Tên
Ảnh
Đánh giá
Khoảng cách

Không hiển thị giá.

Có:

Xem chi tiết
Đặt lịch

↓

Đi tới trang đăng nhập.

3. Hỏi chính sách

↓

GET_POLICY

Hiện tại dùng dữ liệu mẫu.

4. Hướng dẫn đặt lịch

↓

HOW_TO_BOOK

5. Khách vãng lai không được
Đặt lịch.
Xem booking.
Hủy booking.
Favorite.
Theo dõi đơn.

Mọi thao tác sẽ yêu cầu đăng nhập.

Trạng thái hiện tại

Đang thực hiện.

Đã xong:

Tìm dịch vụ.
Hỏi chính sách.

Còn:

Tìm provider.
Hoàn thiện giao diện.
Điều hướng Login.
GIAI ĐOẠN 3 — Gemini + RAG (Kiến thức AI)
Mục tiêu

Biến chatbot thành AI thật thay vì rule-based.

Đồng thời xây dựng hệ thống tri thức (Knowledge Base) ngay từ đầu.

Phần Gemini
Công việc
Tạo Gemini API Key.
Prompt Engineering.
FastAPI gọi Gemini.
Gemini trả JSON:
{
  "intent": "...",
  "parameters": {},
  "reply": "...",
  "needMoreInfo": false
}

Gemini sẽ thay thế phần lớn các câu lệnh:

if ...
elif ...
Phần RAG
Tạo Knowledge Base

Ban đầu chưa có tài liệu chính thức.

Sử dụng dữ liệu mẫu:

knowledge/

booking.md

payment.md

refund.md

cancel.md

faq.md

provider.md

favorite.md

account.md

support.md

...

Sau này chỉ cần thay bằng tài liệu thật.

Xây dựng RAG
Chunking.
Embedding.
Vector Database (ChromaDB hoặc PGVector).
Retriever.
Context Builder.
Gemini trả lời dựa trên Context.
Luồng hoạt động
User

↓

Gemini

↓

Intent

↓

Nếu là câu hỏi kiến thức

↓

Retriever

↓

Vector DB

↓

Knowledge

↓

Gemini

↓

Trả lời
Kết quả

Chatbot có thể trả lời:

Chính sách.
FAQ.
Điều khoản.
Hướng dẫn.
Quy trình.

Không cần hard-code.

GIAI ĐOẠN 4 — Chatbot khách hàng đã đăng nhập
Mục tiêu

Chatbot làm việc với JWT.

Chức năng
Xem booking.
Trạng thái booking.
Favorite.
Theo dõi đơn.
Hủy booking.
Lịch sử.

Chatbot lấy userId từ JWT.

Không yêu cầu người dùng nhập ID.

GIAI ĐOẠN 5 — Đặt lịch bằng hội thoại
Mục tiêu

Chatbot có thể tạo booking.

Ví dụ:

"Tôi muốn đặt lịch."

↓

AI hỏi:

"Dịch vụ gì?"

↓

"Nấu ăn."

↓

"Ngày nào?"

↓

"Tối mai."

↓

"Địa chỉ?"

↓

"Thanh toán?"

↓

booking-service

↓

Tạo booking.

GIAI ĐOẠN 6 — AI nâng cao
Chức năng
Ghi nhớ ngữ cảnh.
Gợi ý dịch vụ.
Gợi ý provider.
Gợi ý theo lịch sử.
So sánh nhà cung cấp.
Theo dõi Map.
Nhắc lịch.
Đề xuất dịch vụ theo mùa.
Chatbot cho Provider.
Chatbot cho Admin.
Dashboard AI.
Tiến độ hiện tại
Giai đoạn 1

95% ✅

Đã gần hoàn thành.

Giai đoạn 2

Đang thực hiện 🟡

Đã hoàn thành:

SEARCH_SERVICES.
GET_POLICY.

Đang làm:

SEARCH_PROVIDERS.
Hoàn thiện giao diện.
Điều hướng đăng nhập.
Giai đoạn 3

Chưa bắt đầu ⏳

Sẽ triển khai ngay sau khi hoàn tất chatbot khách vãng lai, bao gồm Gemini và RAG cùng một lúc.

Giai đoạn 4

Chưa bắt đầu ⏳

Giai đoạn 5

Chưa bắt đầu ⏳

Giai đoạn 6

Chưa bắt đầu ⏳

Kết luận

Hiện tại bạn đang ở Giai đoạn 2. Sau khi hoàn thiện trải nghiệm của khách vãng lai (tìm dịch vụ, tìm nhà cung cấp, giao diện và điều hướng đăng nhập), bước tiếp theo là tích hợp Gemini + RAG. Làm như vậy sẽ giúp chatbot có nền tảng AI và tri thức ngay từ đầu, đồng thời khi Ocean có tài liệu chính thức sau này, bạn chỉ cần cập nhật Knowledge Base và lập chỉ mục lại, không phải thay đổi kiến trúc hay logic của chatbot.