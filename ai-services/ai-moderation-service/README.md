# AI Moderation Service

## Quy chuẩn comment Python

Khi viết mã Python cho dịch vụ này, hãy tuân thủ các quy tắc sau:

- Tuân thủ PEP 8 và PEP 257.
- Viết mã rõ ràng, dễ đọc và dễ bảo trì.
- Dùng `snake_case` cho biến và hàm; dùng `PascalCase` cho tên lớp.
- Mỗi hàm, class và module đều có docstring theo Google Style bằng tiếng Anh.
- Chỉ thêm comment khi thực sự cần để giải thích lý do, nghiệp vụ hoặc thuật toán.
- Không comment những gì code đã thể hiện rõ.
- Comment ngắn gọn, chính xác, đặt ngay phía trên đoạn code liên quan.
- Tránh comment dư thừa như:
  - `# TODO`
  - `# FIXME`
  - `# NOTE`
  - hoặc placeholder cho công việc tương lai.
- Không comment những dòng lệnh đơn giản như:
  ```python
  # Increase i by 1
  i += 1
  ```
- Comment chỉ khi người đọc cần hiểu ý đồ xử lý hoặc nghiệp vụ mà code không thể hiện rõ.
- Giữ phong cách comment thống nhất trong toàn bộ dự án.

## Mục đích

Tài liệu này dành cho module `ai-moderation-service` trong dự án Ocean. Nó giúp đảm bảo chất lượng mã, tính nhất quán và hướng dẫn viết comment/ghi chú đúng chuẩn.
