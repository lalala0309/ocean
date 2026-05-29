# Ocean Project

## Tổng quan

Dự án này bao gồm hai phần chính:

1. **Backend**: `backend/auth-service`
   - Ứng dụng Spring Boot (Java 21)
   - Chịu trách nhiệm xác thực và đăng ký người dùng
   - Sử dụng JWT cho bảo mật REST API
   - Kết nối với MySQL

2. **Frontend**: `frontend/ocean-ui`
   - Ứng dụng React + Vite
   - Giao diện cho người dùng, nhà cung cấp và admin
   - Sử dụng React Router để điều hướng
   - Sử dụng Tailwind CSS, Recharts, OpenLayers (`ol`), Framer Motion

---

## Cấu trúc thư mục

- `backend/auth-service`
  - `pom.xml`: cấu hình Maven và dependency
  - `src/main/java/com/auth_service`
    - `controller`: chứa `AuthController` cho login/register
    - `service`: chứa `AuthService` xử lý logic đăng ký và đăng nhập
    - `config`: chứa cấu hình bảo mật Spring Security
    - `security`: chứa JWT filter và user details
    - `entity`, `dto`, `repository`: mô hình dữ liệu và truy vấn
  - `src/main/resources/application.yaml`: cấu hình server và MySQL

- `frontend/ocean-ui`
  - `package.json`: cấu hình npm và dependency
  - `vite.config.js`: cấu hình Vite
  - `src/App.jsx`: entry React
  - `src/routes/AppRouter.jsx`: định nghĩa các route
  - `src/pages`: chứa các trang cho public/user/provider/admin
  - `src/layouts`: chứa layout cho các nhóm route khác nhau

---

## Backend - auth-service

### Công nghệ

- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- MySQL
- JWT (JJWT)
- Lombok

### Cấu hình hiện tại

Mặc định backend sử dụng cấu hình trong `backend/auth-service/src/main/resources/application.yaml`:

```yaml
server:
  port: 8081

spring:
  datasource:
    url: jdbc:mysql://localhost:3306/auth_db
    username: root
    password: 123456
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: true
```

> Chỉnh sửa giá trị này nếu bạn dùng user/password hoặc database khác.

### API chính

- `POST /api/auth/register`
  - Đăng ký tài khoản mới
- `POST /api/auth/login`
  - Đăng nhập và trả về JWT

### Bảo mật

- `SecurityConfig` cấu hình JWT và tắt session để dùng REST API stateless
- `AuthService` sử dụng `BCryptPasswordEncoder` để mã hóa mật khẩu
- JWT được tạo bằng `JwtService`

### Chạy backend

```bash
cd backend/auth-service
./mvnw spring-boot:run
```

Trên Windows:

```powershell
cd backend/auth-service
.
\mvnw.cmd spring-boot:run
```

---

## Frontend - ocean-ui

### Công nghệ

- React 19
- Vite
- React Router DOM
- Tailwind CSS
- Framer Motion
- Recharts
- OpenLayers

### Các route chính

- Public
  - `/`
  - `/search`
  - `/service-catalog`
  - `/service-registration`
  - `/login`
  - `/register`

- User
  - `/user`
  - `/user/booking-map`
  - `/user/booking-history`
  - `/user/favorites`
  - `/user/profile`
  - `/user/chat`
  - `/user/service/:id`

- Admin
  - `/admin`
  - `/admin/users`
  - `/admin/services`
  - `/admin/complaints`

- Provider
  - `/provider`
  - `/provider/order-confirmation`
  - `/provider/service-packages`
  - `/provider/revenue`
  - `/provider/completed-orders`
  - `/provider/messages`

### Chạy frontend

```bash
cd frontend/ocean-ui
npm install
npm run dev
```

---

## Lưu ý

- Đây là README tổng quan dựa trên trạng thái hiện tại của repo.
- Nếu bạn triển khai trên máy khác, cần cập nhật `application.yaml` cho MySQL và kiểm tra port backend/frontend.
- Frontend hiện tại tương tác với backend qua các API đăng nhập/đăng ký. Các tính năng khác có thể cần bổ sung endpoint tương ứng.

---

## Mở rộng

Các bước tiếp theo nếu muốn phát triển thêm:

- Thêm API backend cho quản lý dịch vụ, đơn hàng, tin nhắn, khiếu nại
- Hoàn thiện frontend cho các trang yêu cầu dữ liệu từ backend
- Thêm xác thực JWT trên frontend và lưu token an toàn
- Triển khai môi trường dev riêng cho backend và frontend
