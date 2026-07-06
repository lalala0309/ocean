# Mô tả hệ thống Chatbot AI cho dự án Ocean

## 1. Giới thiệu

Ocean là một nền tảng kết nối khách hàng với các nhà cung cấp dịch vụ như vệ sinh, sửa chữa, điện nước, điện lạnh và nhiều dịch vụ gia đình khác.

Hệ thống Ocean được xây dựng theo kiến trúc Microservice bằng Spring Boot.

Hiện tại hệ thống gồm các service:

* auth-service
* provider-service
* service-service
* booking-service
* map-service
* favorite-service

Ngoài các microservice trên, hệ thống chatbot được xây dựng theo mô hình kết hợp giữa Spring Boot và FastAPI nhằm tận dụng ưu điểm của cả hai nền tảng.

---

# 2. Kiến trúc Chatbot

Kiến trúc tổng thể:

Frontend (React)

↓

Spring Boot AI Orchestrator

↓

FastAPI LLM/RAG Service

↓

Gemini API

Spring Boot AI Orchestrator đồng thời giao tiếp với các microservice của Ocean.

---

# 3. Vai trò của từng thành phần

## Frontend

Frontend chịu trách nhiệm:

* Hiển thị giao diện chat.
* Gửi tin nhắn của người dùng.
* Hiển thị phản hồi của chatbot.
* Hiển thị các gợi ý, nút thao tác và kết quả tìm kiếm.

---

## Spring Boot AI Orchestrator

Đây là trung tâm điều phối của chatbot.

Spring Boot chịu trách nhiệm:

* Nhận request từ frontend.
* Xác thực JWT.
* Xác định người dùng hiện tại.
* Quản lý session hội thoại.
* Điều phối luồng xử lý.
* Gọi các microservice nghiệp vụ.
* Gọi FastAPI khi cần xử lý AI.
* Tổng hợp dữ liệu từ nhiều service.
* Trả kết quả cuối cùng cho frontend.

Spring Boot không thực hiện suy luận AI.

---

## FastAPI LLM/RAG Service

FastAPI là service chuyên xử lý AI.

FastAPI chịu trách nhiệm:

* Giao tiếp với Gemini API.
* Phân loại intent.
* Trích xuất thông tin từ câu hỏi.
* Xử lý hội thoại đa bước.
* Tạo câu trả lời tự nhiên.
* Xử lý RAG.
* Trả lời các câu hỏi về chính sách và điều khoản.
* Tóm tắt dữ liệu do Spring Boot cung cấp.

FastAPI không truy cập trực tiếp database của Ocean.

---

## Gemini API

Gemini chỉ có nhiệm vụ:

* Hiểu ngôn ngữ tự nhiên.
* Hiểu ý định người dùng.
* Trích xuất thông tin.
* Viết câu trả lời tự nhiên.

Gemini không được phép:

* Truy cập database.
* Gọi microservice.
* Tự thay đổi dữ liệu.
* Tự quyết định nghiệp vụ.

---

# 4. Nguyên tắc hoạt động

Spring Boot là trung tâm điều phối nghiệp vụ.

FastAPI là trung tâm xử lý AI.

Gemini chỉ là mô hình ngôn ngữ.

Mọi thao tác liên quan đến dữ liệu đều phải đi qua Spring Boot.

---

# 5. Chức năng của Chatbot

## Nhóm 1. Tư vấn dịch vụ

Service sử dụng:

* service-service

Chức năng:

* Hiểu nhu cầu khách hàng.
* Gợi ý dịch vụ phù hợp.
* Tìm dịch vụ theo từ khóa.
* Hiển thị thông tin dịch vụ.
* Giải thích nội dung của từng dịch vụ.

Ví dụ:

* Máy lạnh không lạnh nên dùng dịch vụ gì?
* Tôi muốn vệ sinh sofa.

---

## Nhóm 2. Tìm nhà cung cấp

Service sử dụng:

* provider-service
* service-service

Chức năng:

* Tìm nhà cung cấp theo dịch vụ.
* Tìm nhà cung cấp gần khách hàng.
* Hiển thị danh sách nhà cung cấp.
* Hiển thị thông tin chi tiết nhà cung cấp.
* Gợi ý nhà cung cấp phù hợp.

Ví dụ:

* Có thợ sửa điện gần tôi không?
* Tìm tiệm vệ sinh máy lạnh.

---

## Nhóm 3. Tra cứu booking

Service sử dụng:

* booking-service

Chức năng:

* Xem danh sách booking.
* Xem chi tiết booking.
* Kiểm tra trạng thái booking.
* Giải thích trạng thái booking.
* Hướng dẫn đặt lịch.
* Hỗ trợ tạo booking sau khi khách xác nhận.
* Hỗ trợ hủy booking sau khi khách xác nhận.

Ví dụ:

* Đơn hàng của tôi đang ở đâu?
* Tôi muốn hủy đơn.

---

## Nhóm 4. Theo dõi bản đồ

Service sử dụng:

* booking-service
* map-service

Chức năng:

* Kiểm tra đơn có hỗ trợ Live Tracking.
* Hiển thị vị trí nhân viên.
* Hiển thị thời gian cập nhật GPS gần nhất.
* Hướng dẫn mở bản đồ theo dõi.

Ví dụ:

* Nhân viên đang ở đâu?
* Tôi không thấy bản đồ.

---

## Nhóm 5. Nhà cung cấp yêu thích

Service sử dụng:

* favorite-service

Chức năng:

* Xem danh sách yêu thích.
* Thêm nhà cung cấp vào yêu thích.
* Xóa khỏi yêu thích.
* Kiểm tra một nhà cung cấp đã được yêu thích hay chưa.

---

## Nhóm 6. Hỗ trợ tài khoản

Service sử dụng:

* auth-service

Chức năng:

* Xem thông tin tài khoản.
* Hướng dẫn cập nhật hồ sơ.
* Hướng dẫn đổi mật khẩu.
* Hướng dẫn quên mật khẩu.
* Hướng dẫn cấp quyền vị trí.

---

## Nhóm 7. Chính sách và điều khoản

Service sử dụng:

* FastAPI RAG

Chức năng:

* Điều khoản sử dụng.
* Chính sách bảo mật.
* Chính sách hủy đơn.
* Chính sách hoàn tiền.
* FAQ.
* Hướng dẫn sử dụng hệ thống.

Tất cả câu trả lời phải dựa trên tài liệu chính thức của Ocean.

---

## Nhóm 8. AI Assistant

Chatbot có khả năng:

* Hiểu ngôn ngữ tự nhiên.
* Ghi nhớ ngữ cảnh hội thoại.
* Đặt câu hỏi bổ sung khi thiếu thông tin.
* Kết hợp dữ liệu từ nhiều service để trả lời.
* Tóm tắt dữ liệu theo ngôn ngữ tự nhiên.
* Đề xuất bước tiếp theo phù hợp với trạng thái hiện tại.

Ví dụ:

Người dùng hỏi:

"Đơn của tôi hủy có mất phí không?"

Chatbot sẽ:

* Kiểm tra trạng thái booking.
* Tra cứu chính sách hủy đơn bằng RAG.
* Tổng hợp kết quả.
* Trả lời theo đúng dữ liệu thực tế và chính sách của Ocean.

---

# 6. Quy tắc an toàn

* Chatbot không được tự truy cập database.
* Chatbot không được tự thay đổi dữ liệu.
* Chatbot không được tự hủy hoặc tạo booking nếu chưa có xác nhận từ người dùng.
* Mọi dữ liệu nghiệp vụ phải lấy từ các microservice của Ocean.
* Mọi nội dung về chính sách phải lấy từ RAG.
* Nếu không có dữ liệu hoặc tài liệu chính thức, chatbot phải thông báo rõ thay vì tự suy diễn.

---

# 7. Mục tiêu

Chatbot Ocean không chỉ là chatbot hỏi đáp, mà là một AI Customer Assistant có khả năng hiểu ngôn ngữ tự nhiên, hỗ trợ khách hàng trong toàn bộ quá trình sử dụng hệ thống, từ tìm kiếm dịch vụ, lựa chọn nhà cung cấp, theo dõi đơn hàng, tra cứu chính sách đến thực hiện các thao tác nghiệp vụ thông qua các microservice của Ocean.


Giai đoạn 1: Tạo CSDL chatbot_db
Giai đoạn 2: Tạo chatbot-service Spring Boot
Giai đoạn 3: Lưu session + message chat
Giai đoạn 4: Gọi ai-service FastAPI để hiểu intent
Giai đoạn 5: Router intent sang các service Ocean
Giai đoạn 6: Tạo frontend AiChatWidget
Giai đoạn 7: Test khách vãng lai + khách đăng nhập
Giai đoạn 8: Sau này thay rule-based bằng GPT/RAG