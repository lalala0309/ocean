Hãy thiết kế và mô tả chi tiết quy trình quản lý hợp đồng điện tử có chữ ký số cho hệ thống Ocean (sàn cung cấp dịch vụ trực tuyến).

Bối cảnh hệ thống:

- Ocean là nền tảng kết nối khách hàng với nhà cung cấp dịch vụ.
- Dịch vụ được thực hiện ngay sau khi nhà cung cấp nhận đơn, không phải đặt lịch trước nhiều ngày.
- Hệ thống hỗ trợ hai phương thức thanh toán:
  + Thanh toán trực tuyến (Online).
  + Thanh toán khi hoàn thành dịch vụ (COD).
- Nhà cung cấp có quyền từ chối hoặc chấp nhận yêu cầu đặt dịch vụ.
- Ocean đóng vai trò nền tảng trung gian quản lý hợp đồng, giao dịch và giải quyết tranh chấp.

Yêu cầu xây dựng quy trình:

1. Mô tả đầy đủ luồng nghiệp vụ từ lúc khách gửi yêu cầu đến khi giao dịch hoàn tất.

Luồng mong muốn:

- Khách hàng chọn dịch vụ.
- Chọn nhà cung cấp.
- Nhập địa điểm và ghi chú.
- Gửi yêu cầu sử dụng dịch vụ.
- Booking chuyển sang trạng thái chờ nhà cung cấp xác nhận.
- Nhà cung cấp xem thông tin đơn (chỉ hiển thị thông tin cần thiết, chưa hiển thị số điện thoại và địa chỉ chi tiết).
- Nhà cung cấp có thể từ chối hoặc chấp nhận đơn.
- Nếu từ chối thì kết thúc quy trình.
- Nếu chấp nhận thì hệ thống tự động sinh hợp đồng điện tử.
- Khách hàng xem hợp đồng và ký số.
- Nhà cung cấp xem hợp đồng và ký số.
- Sau khi cả hai bên hoàn tất chữ ký số, hợp đồng có hiệu lực.
- Lúc này hệ thống mới hiển thị đầy đủ thông tin liên hệ của hai bên.
- Nếu thanh toán Online thì khách thanh toán và Ocean giữ tiền cho đến khi hoàn thành dịch vụ.
- Nếu thanh toán COD thì khách thanh toán trực tiếp cho nhà cung cấp sau khi hoàn thành dịch vụ.
- Nhà cung cấp thực hiện dịch vụ.
- Nhà cung cấp xác nhận đã hoàn thành.
- Khách xác nhận hoàn thành hoặc gửi khiếu nại.
- Nếu không có tranh chấp thì giao dịch hoàn tất.
- Nếu có tranh chấp thì Admin xử lý dựa trên hợp đồng và các bằng chứng.

2. Giải thích chi tiết mục đích của từng bước trong quy trình.

3. Phân tích vì sao hợp đồng chỉ được sinh sau khi nhà cung cấp chấp nhận đơn.

4. Phân tích vì sao chữ ký số được thực hiện trước khi hiển thị thông tin liên hệ của hai bên nhằm hạn chế giao dịch ngoài nền tảng.

5. Mô tả chi tiết quy trình chữ ký số sử dụng mật mã khóa công khai:

- Mỗi tài khoản được sinh một cặp khóa RSA 2048 hoặc ECC.
- Public Key được lưu trong hệ thống.
- Private Key thuộc về người dùng và được bảo vệ.
- Sau khi sinh hợp đồng PDF, hệ thống tính giá trị băm SHA-256.
- Người ký sử dụng Private Key để ký lên giá trị băm.
- Hệ thống lưu chữ ký số, thời gian ký, thuật toán sử dụng và giá trị băm.
- Khi mở hợp đồng, hệ thống dùng Public Key để xác minh chữ ký và kiểm tra tính toàn vẹn của tài liệu.

6. Phân tích ba tính chất bảo mật đạt được:

- Authentication (Xác thực).
- Integrity (Toàn vẹn dữ liệu).
- Non-Repudiation (Không thể chối bỏ).

7. Mô tả vai trò của hợp đồng điện tử trong hệ thống:

- Là căn cứ xác nhận quyền và nghĩa vụ của hai bên.
- Là cơ sở giải quyết tranh chấp.
- Là bằng chứng khi khách hoặc nhà cung cấp vi phạm cam kết.
- Góp phần hạn chế giao dịch ngoài nền tảng.

8. Đề xuất các trạng thái của Booking, Contract và Payment trong toàn bộ quy trình.

9. Trình bày quy trình dưới dạng lưu đồ (flowchart), mô tả nghiệp vụ và giải thích theo phong cách của một luận văn hoặc đồ án tốt nghiệp.