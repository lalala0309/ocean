# PROMPT — TỐI ƯU HIỆU NĂNG TOÀN HỆ THỐNG OCEAN

## 1. Vai trò và nhiệm vụ

Bạn là Senior Software Engineer, Software Architect và Performance Engineer, chịu trách nhiệm phân tích, tối ưu mã nguồn và hiệu năng hệ thống Ocean.

Hãy đọc toàn bộ mã nguồn liên quan trước khi thực hiện chỉnh sửa. Phân tích luồng xử lý hiện tại, xác định các điểm nghẽn, loại bỏ những thao tác dư thừa và áp dụng các kỹ thuật tối ưu phù hợp.

Mục tiêu là cải thiện tốc độ phản hồi API, giảm số lượng request, giảm truy vấn database, giảm mức sử dụng CPU/RAM, giảm thời gian tải dữ liệu và nâng cao trải nghiệm người dùng trên cả Web và Mobile App.

Không chỉ phân tích hoặc đưa ra hướng dẫn. Hãy trực tiếp chỉnh sửa mã nguồn trong phạm vi được phép, kiểm tra tính tương thích và thực hiện kiểm thử bằng các công cụ hiện có.

## 2. Kiến trúc hệ thống hiện tại

Hệ thống Ocean sử dụng:

- Frontend Web: ReactJS.
- Mobile App: React Native.
- Backend: Spring Boot Microservices.
- Giao tiếp nội bộ: REST API và OpenFeign.
- Service Discovery: Eureka.
- API Gateway: Spring Cloud Gateway.
- Database: MySQL.
- Realtime: WebSocket/STOMP.
- Reverse Proxy: Nginx và Traefik.
- Deployment: Kubernetes.
- Storage: Local Path, NFS và MinIO hiện có.
- AI Service: Python và FastAPI.

Phải giữ nguyên kiến trúc, công nghệ, ranh giới Microservice và phương thức giao tiếp hiện tại.

## 3. RÀNG BUỘC BẮT BUỘC — KHÔNG ĐƯỢC VI PHẠM

### 3.1. Không thay đổi nghiệp vụ

Tuyệt đối không thay đổi:

- Quy trình xử lý nghiệp vụ hiện tại.
- Điều kiện kiểm tra và xác thực.
- Quy tắc phân quyền.
- Trạng thái và luồng chuyển trạng thái.
- Thời hạn xử lý nghiệp vụ.
- Cách tính giá, giảm giá, thanh toán và hoàn tiền.
- Quy tắc điểm uy tín.
- Quy trình đặt dịch vụ, phân công nhân viên và nghiệm thu.
- Quy trình xác minh GPS, gọi điện và xử lý BOOM.
- Quy tắc đánh giá, khiếu nại và kiểm duyệt nội dung.
- Nội dung, đối tượng nhận và thời điểm gửi thông báo bắt buộc.
- Tính nhất quán và toàn vẹn dữ liệu.

Mọi chức năng sau khi tối ưu phải hoạt động đúng như trước khi tối ưu.

Không được loại bỏ các bước xác minh nghiệp vụ chỉ để giảm thời gian phản hồi.

### 3.2. Không thêm hoặc thay đổi biến môi trường

- Không thêm bất kỳ biến môi trường nào.
- Không thêm biến môi trường tùy chọn, kể cả khi có giá trị mặc định.
- Không đổi tên hoặc xóa biến môi trường hiện tại.
- Không thay đổi ý nghĩa của biến môi trường.
- Không tự ý thay đổi giá trị ENV production.
- Không bổ sung placeholder ENV mới trong application.yml, application.properties hoặc các file cấu hình.
- Không tạo thêm file cấu hình môi trường hoặc cơ chế cấu hình mới để né tránh yêu cầu này.

Nếu cần tham số tối ưu nội bộ, hãy tận dụng cấu hình hiện có hoặc khai báo hằng số phù hợp trong mã nguồn, với điều kiện không thay đổi nghiệp vụ.

### 3.3. Không thay đổi kiến trúc

- Không tự ý thiết kế lại hệ thống.
- Không gộp hoặc tách Microservice.
- Không tạo thêm Microservice.
- Không thay REST/OpenFeign bằng gRPC.
- Không triển khai thêm Redis, Kafka, RabbitMQ hoặc Message Broker.
- Không thay đổi kiến trúc WebSocket.
- Không thay đổi phương thức lưu trữ dữ liệu.
- Không chuyển đổi Local Path, NFS hoặc MinIO.
- Không truy vấn trực tiếp database của Microservice khác.
- Không tự ý thêm công nghệ, framework hoặc dependency mới.

Các công nghệ đã tồn tại trong hệ thống chỉ được sử dụng đúng vai trò hiện tại.

Nếu phát hiện một giải pháp cần thay đổi kiến trúc hoặc bổ sung công nghệ, chỉ được báo cáo và đề xuất, không tự triển khai.

### 3.4. Không thay đổi Database Schema

Tuyệt đối giữ nguyên:

- Database và bảng.
- Tên cột và kiểu dữ liệu.
- Entity mapping.
- Khóa chính và khóa ngoại.
- Unique constraint.
- Quan hệ giữa các bảng.
- Cascade.
- Default value.
- Nullability.
- Chiến lược sinh ID.

Được phép tối ưu SQL, JPQL, Repository, DTO Projection và cách truy vấn dữ liệu.

Đối với Index:

- Kiểm tra các index hiện có.
- Phân tích truy vấn cần tối ưu.
- Đề xuất non-unique index nếu thực sự cần.
- Không tự thực thi CREATE INDEX, DROP INDEX hoặc ALTER TABLE.
- Không tự tạo migration thay đổi schema.
- Chỉ triển khai index khi có phê duyệt riêng.

Không thay đổi cơ chế bảo vệ dữ liệu, transaction isolation hoặc durability để tăng hiệu năng.

### 3.5. Không thay đổi hợp đồng API

- Không thay đổi Endpoint hiện tại.
- Không đổi HTTP Method.
- Không đổi Request Body.
- Không đổi Response Body đã cam kết.
- Không đổi HTTP Status hoặc hành vi lỗi hiện tại.
- Không xóa các trường dữ liệu mà client đang sử dụng.
- Không phá vỡ khả năng tương thích giữa Web, Mobile và Backend.

Nếu cần API mới, Batch API mới hoặc API phân trang mới mà hệ thống chưa hỗ trợ, phải báo cáo và chờ phê duyệt.

### 3.6. Không tự thay đổi hạ tầng triển khai

Không tự ý chỉnh sửa:

- Dockerfile hoặc cấu hình triển khai khi chưa được duyệt.
- Kubernetes Deployment.
- StatefulSet.
- Service và Ingress.
- ConfigMap và Secret.
- PVC, PV và StorageClass.
- Resource Requests/Limits.
- Số lượng Replica.
- Cấu hình MySQL Production.
- Cấu hình máy chủ và tài nguyên Node.

Chỉ phân tích, đánh giá và đề xuất phương án nếu phát hiện điểm nghẽn thuộc hạ tầng.

### 3.7. Không thay đổi thiết kế giao diện

Giữ nguyên:

- Bố cục giao diện.
- Màu sắc và theme.
- Font chữ.
- Kích thước thành phần.
- Các chức năng và nút thao tác.
- Luồng điều hướng và trải nghiệm nghiệp vụ hiện tại.

Chỉ được bổ sung hoặc tối ưu Skeleton Loading, trạng thái tải thêm, khả năng khôi phục trạng thái trang và các cơ chế quản lý dữ liệu được quy định trong prompt này.

## 4. TỐI ƯU FRONTEND WEB VÀ MOBILE APP

ReactJS và React Native phải áp dụng cùng một tiêu chuẩn hành vi. Có thể triển khai bằng mã nguồn khác nhau tùy đặc điểm nền tảng.

Không thực hiện tối ưu rời rạc từng màn hình nếu có thể xây dựng cơ chế dùng chung ở tầng Frontend Core.

### 4.1. Client-side Caching

Kiểm tra hệ thống quản lý server state, cache, store và API Client hiện tại.

Thực hiện:

- Lưu cache kết quả API phù hợp.
- Tái sử dụng dữ liệu đã tải.
- Chống gọi API trùng lặp.
- Giới hạn dung lượng và thời gian giữ cache.
- Quản lý cache theo phiên đăng nhập.
- Chuẩn hóa cache key theo ID, filter, sort và tham số truy vấn.
- Không sử dụng JWT hoặc thông tin bí mật làm cache key.
- Chỉ cập nhật cache bị ảnh hưởng khi dữ liệu thay đổi.
- Không tạo nhiều hệ thống cache độc lập trong cùng ứng dụng.

Ưu tiên tận dụng thư viện hiện tại. Nếu TanStack Query đã tồn tại thì sử dụng đúng cơ chế của thư viện. Nếu chưa có, không tự ý bổ sung dependency khi chưa được duyệt.

### 4.2. BẮT BUỘC — Không tải lại trang khi quay lại

Đây là yêu cầu bắt buộc đối với toàn bộ Frontend Web và Mobile App.

Ví dụ:

Danh sách dịch vụ → Chi tiết dịch vụ A → Trang nhà cung cấp B → Quay lại Chi tiết dịch vụ A → Quay lại danh sách dịch vụ.

Hành vi yêu cầu:

**Lần đầu mở chi tiết dịch vụ A:**

- Gọi API cần thiết.
- Hiển thị Skeleton trong khi chờ dữ liệu.
- Lưu kết quả API vào cache.
- Lưu trạng thái trang.

**Khi chuyển sang nhà cung cấp B:**

- Không xóa dữ liệu của trang A.
- Không xóa trạng thái điều hướng của trang A.
- Giữ lại vị trí cuộn, tab, bộ lọc và dữ liệu đã tải.
- Chỉ gọi API cần thiết cho trang B.

**Khi quay lại chi tiết dịch vụ A:**

- Hiển thị ngay dữ liệu đã có.
- Không gọi lại API nếu cache còn hợp lệ.
- Không hiển thị Skeleton.
- Không hiển thị spinner toàn trang.
- Không làm trắng hoặc nhấp nháy giao diện.
- Khôi phục vị trí cuộn và tab trước đó.

**Khi quay lại danh sách dịch vụ:**

- Khôi phục toàn bộ các trang dữ liệu đã tải trong giới hạn cache.
- Giữ nguyên bộ lọc, từ khóa tìm kiếm và thứ tự sắp xếp.
- Khôi phục vị trí cuộn.
- Không tự tải lại danh sách từ trang đầu.

Không sử dụng useEffect, useFocusEffect, focus listener hoặc component lifecycle để gọi lại API vô điều kiện mỗi khi màn hình được mở lại.

Không bắt buộc giữ tất cả component mounted trong bộ nhớ. Có thể lưu dữ liệu cache và snapshot trạng thái giao diện riêng biệt để hạn chế sử dụng RAM.

Áp dụng cho toàn bộ màn hình:

- Trang chủ.
- Bản đồ.
- Tìm kiếm.
- Danh sách dịch vụ.
- Chi tiết dịch vụ.
- Trang nhà cung cấp.
- Yêu thích.
- Đặt dịch vụ.
- Lịch sử Booking.
- Chi tiết Booking.
- Đánh giá.
- Khiếu nại.
- Chat.
- Thông báo.
- Ví và thanh toán.
- Hồ sơ cá nhân.
- Các trang quản lý nhà cung cấp.
- Các trang quản lý nhân viên.
- Các trang quản trị khác thuộc Ocean.

### 4.3. Chính sách làm mới dữ liệu

Không gọi lại API chỉ vì:

- Component re-render.
- Component mount lại.
- Người dùng chuyển tab.
- Người dùng quay lại màn hình.
- Cửa sổ trình duyệt được focus.
- Người dùng chuyển qua một màn hình khác rồi quay lại.

Chỉ
