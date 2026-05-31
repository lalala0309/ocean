# Ocean Project

## Tổng quan

Dự án này gồm:

1. **Backend**: nhiều microservice Spring Boot
   - `backend/auth-service`
   - `backend/service-service`
   - `backend/provider-service`
   - Mỗi service là ứng dụng Java 21 + Spring Boot, kết nối MySQL
2. **Frontend**: `frontend/ocean-ui`
   - Ứng dụng React + Vite
   - Giao diện cho người dùng, nhà cung cấp và admin
   - Sử dụng React Router, Tailwind CSS, Recharts, OpenLayers (`ol`), Framer Motion

---

## Cấu trúc thư mục

- `backend/auth-service`
  - `pom.xml`: cấu hình Maven và dependency
  - `src/main/resources/application.yaml`: cấu hình server và MySQL
  - `src/main/java/com/auth_service`: mã nguồn API xác thực

- `backend/service-service`
  - `pom.xml`: cấu hình Maven và dependency
  - `src/main/resources/application.yaml`: cấu hình server và MySQL
  - `src/main/java/com/service_service`: mã nguồn xử lý dịch vụ

- `backend/provider-service`
  - `pom.xml`: cấu hình Maven và dependency
  - `src/main/resources/application.yaml`: cấu hình server và MySQL
  - `src/main/java/com/provider_service`: mã nguồn dành cho nhà cung cấp

- `frontend/ocean-ui`
  - `package.json`: cấu hình npm và dependency
  - `vite.config.js`: cấu hình Vite
  - `src/App.jsx`: entry React
  - `src/routes/AppRouter.jsx`: định nghĩa các route
  - `src/pages`: chứa trang cho public/user/provider/admin
  - `src/layouts`: chứa layout cho các nhóm route khác nhau

---

## Backend

### Công nghệ chung

- Java 21
- Spring Boot 3.5.x
- Spring Data JPA / JDBC
- MySQL
- Lombok
- Maven

### Các service hiện có

#### `backend/auth-service`
- Port: `8081`
- Database mặc định: `jdbc:mysql://localhost:3306/auth_db`
- Chức năng chính: xác thực, đăng ký người dùng, JWT, OAuth2 Google cấu hình qua `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`

#### `backend/service-service`
- Port: `8082`
- Database mặc định: `jdbc:mysql://localhost:3306/auth_db`
- Chức năng chính: xử lý logic liên quan đến dịch vụ

#### `backend/provider-service`
- Port: `8083`
- Database mặc định: `jdbc:mysql://localhost:3306/provider_db`
- Chức năng chính: API cho nhà cung cấp

### Chạy từng service

`auth-service`
```bash
cd backend/auth-service
./mvnw spring-boot:run
```
Trên Windows:
```powershell
cd backend/auth-service
mvn spring-boot:run
```

`service-service`
```bash
cd backend/service-service
mvn spring-boot:run
```
Trên Windows:
```powershell
cd backend/service-service
mvn spring-boot:run
```

`provider-service`
```bash
cd backend/provider-service
mvn spring-boot:run
```
Trên Windows:
```powershell
cd backend/provider-service
mvn spring-boot:run
```

---

## Frontend - ocean-ui

### Công nghệ

- React 19
- Vite
- React Router DOM
- Tailwind CSS 4
- Framer Motion
- Recharts
- OpenLayers
- Axios
- Google OAuth

### Lệnh chạy

```bash
cd frontend/ocean-ui
npm install
npm run dev
```

### Tính năng bản đồ và vị trí

- `Login` sẽ yêu cầu quyền truy cập vị trí và lưu `userLocation` vào `localStorage`.
- `BookingMap` dùng vị trí thực tế của người dùng để hiển thị user dot và radar circle trên OpenLayers.
- Lọc bán kính trong `BookingMap` được tính toán dựa trên khoảng cách thật giữa vị trí người dùng và từng provider/service.

---

## Các route chính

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

---

## Lưu ý

- Cập nhật `application.yaml` nếu bạn dùng cấu hình MySQL khác.
- Kiểm tra cổng backend khi chạy đồng thời nhiều service.
- Hiện tại frontend đang tương tác qua API backend; các endpoint khác có thể chưa được triển khai đầy đủ.

---

## Mở rộng

- Thêm API cho quản lý dịch vụ, đơn hàng, tin nhắn, khiếu nại
- Hoàn thiện frontend cho các trang yêu cầu dữ liệu từ backend
- Thêm xác thực JWT và bảo mật token trên frontend
- Thiết lập môi trường dev riêng cho mỗi service
