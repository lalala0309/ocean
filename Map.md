# Thiết kế và xây dựng chức năng Map Live chỉ đường cho dự án Ocean

## Mô tả dự án

Tôi đang phát triển dự án **Ocean** theo kiến trúc:

Spring Boot Microservice
ReactJS
MySQL
Redis
WebSocket

---

# Mục tiêu chức năng

Có hai trường hợp.

## Trường hợp 1

Provider là nhà cung cấp dịch vụ cá nhân.
Khi Booking chuyển sang:

ON_THE_WAY

Provider mở màn hình chỉ đường.
Hệ thống:

Hiển thị bản đồ.
Hiển thị đường đi.
Bắt đầu gửi GPS realtime.
Khách hàng có thể theo dõi vị trí provider.

---

## Trường hợp 2

Provider là cửa hàng.
Booking đã có nhân viên được phân công trong:

booking_assignments.staff_user_id

Khi Booking chuyển sang:

ON_THE_WAY

Nhân viên mở màn hình chỉ đường.
Hệ thống:

Hiển thị bản đồ.
Hiển thị đường đi.
Gửi GPS realtime.
Khách hàng theo dõi được vị trí nhân viên.

---

# Công nghệ sử dụng

## Backend
Spring Boot
Spring WebSocket
STOMP
SockJS
Spring Security
Spring Data Redis
Spring Data JPA
OpenFeign
MySQL
Redis

---

## Frontend

ReactJS
React Leaflet
Leaflet
@stomp/stompjs
sockjs-client
HTML5 Geolocation API

---

## Bản đồ

OpenStreetMap

---

## Chỉ đường

OSRM API

---

# Vai trò từng công nghệ

## Booking

Booking quản lý:

Booking
Trạng thái Booking
Vị trí khách hàng
Thông tin provider
Thông tin nhân viên được phân công
Booking không xử lý realtime.

---

## Redis

Redis dùng để lưu:
Vị trí realtime mới nhất của người đang di chuyển.

Ví dụ:
tracking:booking:{bookingId}

Redis chỉ lưu tạm.
Khi kết thúc hành trình sẽ xóa.
Không lưu thêm vào MySQL.

---

## WebSocket

WebSocket dùng để:

Provider hoặc nhân viên gửi GPS.
Backend nhận GPS.
Backend gửi GPS cho khách hàng theo thời gian thực.

---

## Leaflet

Leaflet dùng để:

Hiển thị bản đồ.
Hiển thị vị trí khách.
Hiển thị vị trí người thực hiện.
Hiển thị tuyến đường.

---

## OSRM

OSRM dùng để:

Tính tuyến đường.
Khoảng cách.
Thời gian dự kiến.

---

# Luồng hoạt động

## Bước 1

Khách hàng tạo Booking.

Booking lưu:
        customer_location

Booking có trạng thái:
        PENDING

---

## Bước 2

Provider xử lý Booking theo đúng luồng hiện có.
Map Live không can thiệp.

---

## Bước 3

Khi Booking chuyển sang:
        ON_THE_WAY

Map Live được kích hoạt.
Map Live không thay đổi trạng thái.
Map Live chỉ kiểm tra:
        booking.status == ON_THE_WAY


---

## Bước 4

Xác định người đang di chuyển.

### Nếu là Provider cá nhân

Lấy:
booking.provider_id

Gọi Provider Service:
/api/providers/profile/public/{providerId}

Lấy:
provider.userId

Đây chính là user gửi GPS.

---

### Nếu là cửa hàng

Đọc:
booking_assignments.staff_user_id

Đây là user gửi GPS.
Không cần sửa Database.

---

## Bước 5

Người thực hiện mở màn hình chỉ đường.

Frontend:

Leaflet hiển thị bản đồ.
Hiển thị vị trí khách.
Hiển thị vị trí hiện tại.
OSRM tính tuyến đường.

---

## Bước 6

Frontend lấy GPS.
Sử dụng:
navigator.geolocation.watchPosition()

Mỗi khi vị trí thay đổi:

Latitude
Longitude
Speed
Heading

được gửi qua WebSocket.

---

## Bước 7

Backend nhận GPS.
Backend thực hiện:
        Kiểm tra Booking tồn tại.
        Kiểm tra Booking đang ON_THE_WAY.
        Xác định user gửi GPS.
        Kiểm tra đúng người thực hiện.
        Lưu vị trí mới nhất vào Redis.
        Publish vị trí mới qua WebSocket.
Redis lưu:
        tracking:booking:{bookingId}

---

## Bước 8

Khách hàng bấm: Theo dõi
Frontend:

        Lấy dữ liệu Tracking ban đầu.

        Hiển thị Leaflet.

        Subscribe WebSocket.

Backend:

        Đọc customer_location từ Booking.
        Xác định người đang di chuyển.
        Lấy vị trí mới nhất từ Redis.
        Trả dữ liệu cho Frontend.
---

## Bước 9

Realtime.

Người thực hiện di chuyển.
↓
Frontend gửi GPS.
↓
Backend cập nhật Redis.
↓
Backend publish WebSocket.
↓
Khách nhận GPS mới.
↓
Marker trên Leaflet di chuyển.
↓
OSRM cập nhật tuyến đường.

---

## Bước 10

Booking chuyển: ARRIVED

Map Live:
        Dừng gửi GPS.
        Ngắt WebSocket.
        Xóa dữ liệu Tracking trong Redis.
---

## Bước 11

Booking tiếp tục theo luồng hiện có:

IN_PROGRESS

↓

COMPLETION_CONFIRMING

↓

COMPLETED

Map Live kết thúc.

---

# Luồng tổng quát

Booking chuyển ON_THE_WAY
        ↓
Map Live được kích hoạt
        ↓
Người thực hiện mở màn hình chỉ đường
        ↓
Frontend lấy GPS
        ↓
WebSocket gửi GPS
        ↓
Booking Service nhận GPS
        ↓
Redis lưu vị trí realtime
        ↓
WebSocket publish vị trí
        ↓
Khách hàng nhận vị trí mới
        ↓
Leaflet cập nhật Marker
        ↓
OSRM cập nhật tuyến đường
        ↓
Booking chuyển ARRIVED
        ↓
Map Live dừng hoạt động

---

# Kết quả mong muốn

Chức năng Map Live hoạt động độc lập với Booking.
Booking vẫn giữ nguyên toàn bộ logic hiện tại.
Map Live chỉ sử dụng:
        Trạng thái Booking.
        Thông tin Provider.
        Thông tin nhân viên.
        Vị trí khách hàng.

Redis chịu trách nhiệm lưu vị trí realtime.
WebSocket chịu trách nhiệm truyền dữ liệu realtime.
Leaflet hiển thị bản đồ.
OSRM tính tuyến đường.

# Bổ sung yêu cầu tối ưu Map Live

Khi thiết kế Map Live, cần tối ưu phần lấy GPS và gọi OSRM để tránh giật lag, spam request và bị OSRM chặn IP.

## 1. Tối ưu gửi GPS từ người thực hiện

Frontend sử dụng:
navigator.geolocation.watchPosition()

Tuy nhiên GPS điện thoại có thể bị nhiễu tín hiệu. Khi người thực hiện đứng yên, tọa độ vẫn có thể nhảy lệch vài mét.
Vì vậy không được gửi vị trí mỗi lần `watchPosition()` trả về.

Cần xử lý:
Chỉ gửi vị trí qua WebSocket tối đa mỗi 3–5 giây một lần.

Đồng thời chỉ gửi nếu vị trí mới cách vị trí cũ ít nhất:
5 mét

Cách kiểm tra khoảng cách có thể dùng công thức Haversine hoặc hàm distance của Leaflet.
Luồng gửi GPS tối ưu:

GPS có vị trí mới
        ↓
Kiểm tra lần gửi gần nhất đã qua 3–5 giây chưa
        ↓
Kiểm tra vị trí mới cách vị trí cũ ít nhất 5m chưa
        ↓
Nếu đạt điều kiện thì gửi WebSocket
        ↓
Nếu không đạt thì bỏ qua

---

## 2. Tối ưu cập nhật marker phía khách hàng

Khách hàng nhận vị trí realtime qua WebSocket.

Khi nhận vị trí mới:
        Chỉ cập nhật marker trên bản đồ.
        Không gọi OSRM lại ngay mỗi lần nhận vị trí.
        Marker có thể cập nhật mỗi 3–5 giây.
        Nếu muốn mượt hơn, có thể animate marker từ vị trí cũ sang vị trí mới.

---

## 3. Tối ưu gọi OSRM

Không được gọi OSRM mỗi lần nhận GPS mới.

Chỉ gọi OSRM trong các trường hợp:

        Lần đầu mở bản đồ.
        Sau mỗi 30 giây.
        Hoặc khi người thực hiện đi lệch khỏi tuyến đường cũ quá xa.

Ví dụ:
Nếu vị trí hiện tại cách tuyến đường cũ hơn 30–50 mét
thì gọi OSRM để tính lại tuyến đường.

Luồng gọi OSRM tối ưu:

Khách mở bản đồ
        ↓
Gọi OSRM lần đầu để vẽ tuyến đường
        ↓
Nhận GPS realtime qua WebSocket
        ↓
Cập nhật marker liên tục
        ↓
Không gọi OSRM mỗi lần
        ↓
Sau 30 giây hoặc khi lệch tuyến quá xa
        ↓
Gọi OSRM để vẽ lại tuyến đường

---

## 4. Tần suất đề xuất

Gửi GPS qua WebSocket: 3–5 giây/lần
Điều kiện khoảng cách tối thiểu: 5 mét
Cập nhật marker: mỗi khi nhận vị trí hợp lệ
Gọi OSRM: 30 giây/lần hoặc khi lệch tuyến 30–50 mét
Redis TTL cho vị trí realtime: 30–60 phút

---

## 5. Mục tiêu tối ưu

Việc tối ưu này giúp:

Giảm spam WebSocket.
Giảm số lần ghi Redis.
Giảm lag frontend.
Tránh bị OSRM public server chặn IP.
Tiết kiệm pin điện thoại.
Map Live hoạt động mượt hơn.

---

# Luồng Map Live sau khi tối ưu

Người thực hiện bấm Chỉ đường
        ↓
Booking đang ON_THE_WAY
        ↓
Frontend bật watchPosition()
        ↓
GPS trả vị trí mới
        ↓
Frontend lọc GPS:
   - đủ 3–5 giây chưa
   - cách vị trí cũ ít nhất 5m chưa
        ↓
Nếu hợp lệ thì gửi WebSocket
        ↓
Backend lưu Redis
        ↓
Backend publish cho khách
        ↓
Khách cập nhật marker
        ↓
OSRM chỉ gọi lần đầu, sau 30 giây hoặc khi lệch tuyến




Demo không phải "giả" — nhân viên vẫn gửi WebSocket thật mỗi 5s, khách nhận đúng dữ liệu đó qua server. Sự khác biệt duy nhất giữa demo và thật là nguồn toạ độ: demo lấy từ route OSRM nội suy, thật lấy từ navigator.geolocation. Còn lại toàn bộ luồng WebSocket → server → Redis → broadcast → khách là y hệt nhau.