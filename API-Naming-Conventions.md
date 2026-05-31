# API Naming Conventions

## Mục đích
Tài liệu này định nghĩa quy tắc đặt tên API cho toàn bộ dự án `ocean`, nhằm đảm bảo:

- API rõ ràng, dễ đọc
- Dễ mở rộng và duy trì
- Thống nhất giữa backend và frontend

## Nguyên tắc chung

### Đường dẫn (endpoint)

- Dùng `kebab-case` cho đường dẫn.
- Sử dụng danh từ số nhiều để biểu thị tài nguyên.
- Tránh dùng động từ trong đường dẫn.
- Thêm `version` nếu cần hỗ trợ đa phiên bản, ví dụ: `/api/v1/services`.

**Ví dụ**:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/google`
- `GET /api/users`
- `GET /api/users/{id}`
- `PUT /api/users/{id}`
- `DELETE /api/users/{id}`

### Phương thức HTTP

- `GET` — lấy dữ liệu hoặc danh sách
- `POST` — tạo mới dữ liệu
- `PUT` — cập nhật toàn bộ tài nguyên
- `PATCH` — cập nhật một phần tài nguyên
- `DELETE` — xóa tài nguyên

### Truy vấn và phân trang

- Dùng query string cho lọc, sắp xếp, phân trang.
- Tên query nên ngắn gọn, rõ nghĩa.

**Ví dụ**:

- `/api/services?category=cleaning&sort=price_asc&page=1&size=20`
- `/api/users?role=admin`

### Trả về dữ liệu

- Nên đóng gói response theo chính sách nhất quán.
- Có thể dùng cấu trúc kiểu:

```json
{
  "success": true,
  "data": { ... },
  "message": "",
  "errors": null
}
```

### Đặt tên DTO

- Request DTO: kết thúc bằng `RequestDTO`
- Response DTO: kết thúc bằng `ResponseDTO`
- Nếu chung cho nhiều cách login, dùng `AuthResponseDTO`

**Ví dụ**:

- `LoginUserRequestDTO`
- `LoginUserResponseDTO`
- `GoogleLoginRequestDTO`
- `AuthResponseDTO`

## Quy tắc cho dự án `ocean`

### Backend

- Phần auth nên dùng `/api/auth/...`
- Tài nguyên người dùng nên dùng `/api/users/...`
- Tài nguyên dịch vụ nên dùng `/api/services/...`
- Tài nguyên quản trị nên dùng `/api/admin/...`

### Frontend

- Đối với request, luôn dùng token theo một key nhất quán: `token`
- Không lưu hai tên khác nhau cho cùng một JWT
- Logout phải xóa tất cả key liên quan tới phiên đăng nhập

## Thực hành tốt

- Nếu cần route mới, ưu tiên thêm danh từ cụ thể và giữ endpoint ngắn gọn.
- Tránh đặt endpoint theo hành động riêng biệt, ví dụ: không dùng `/api/user/delete`.
- Với OAuth/GitHub/Google, nên vẫn trả response theo chuẩn token chung.

## Ví dụ chi tiết cho `auth-service`

| Chức năng | HTTP | Endpoint | Mô tả |
|---|---|---|---|
| Đăng ký email | POST | `/api/auth/register` | Tạo tài khoản mới |
| Đăng nhập email | POST | `/api/auth/login` | Đăng nhập bằng email/password |
| Đăng nhập Google | POST | `/api/auth/google` | Xác thực Google IdToken |
| Lấy profile | GET | `/api/users/{id}` | Lấy thông tin người dùng |

---

## Gợi ý mở rộng

- Nếu thêm API mới cho quản lý khiếu nại: `/api/complaints`
- Nếu thêm báo cáo doanh thu: `/api/reports/revenue`
- Nếu cần APIs riêng cho provider: `/api/providers/...`

> Luôn giữ endpoint rõ ràng, tránh trùng nghĩa, và đồng bộ token/DTO giữa các luồng login.
