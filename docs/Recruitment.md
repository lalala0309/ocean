# Thiết kế chức năng tuyển dụng nhân viên cho nhà cung cấp dịch vụ

# 1. Mục tiêu

Xây dựng chức năng tuyển dụng nhân viên dành cho các nhà cung cấp dịch vụ trong hệ thống.

Chức năng này cho phép:

* Nhà cung cấp tạo và quản lý các bài đăng tuyển dụng.
* Người dùng tìm kiếm và ứng tuyển vào các vị trí tuyển dụng.
* Nhà cung cấp quản lý hồ sơ ứng tuyển.
* Thực hiện quy trình tuyển dụng từ lúc nộp hồ sơ đến khi tuyển dụng thành công.
* Tự động gửi thông báo qua Email và thông báo trên hệ thống (Web Notification).

---

# 2. Quy trình tổng thể

Quy trình tuyển dụng gồm các bước sau:

```text
Nhà cung cấp tạo bài tuyển dụng

↓

Bài tuyển dụng được hiển thị trên trang Tuyển dụng

↓

Người dùng xem thông tin tuyển dụng

↓

Điền thông tin ứng tuyển

↓

Tải lên các tài liệu minh chứng (nếu yêu cầu)

↓

Gửi hồ sơ

↓

Nhà cung cấp xem hồ sơ

↓

Đánh giá hồ sơ

↓

Hẹn phỏng vấn hoặc từ chối

↓

Thông báo cho ứng viên

↓

Thực hiện phỏng vấn

↓

Đánh giá kết quả

↓

Tuyển dụng thành công

↓

Tạo tài khoản nhân viên

↓

Gửi Email chứa thông tin tài khoản

↓

Ứng viên đăng nhập và trở thành nhân viên của nhà cung cấp
```

---

# 3. Trang tuyển dụng

Hệ thống cần xây dựng một trang tuyển dụng tập trung.

Trang này hiển thị toàn bộ các bài đăng tuyển dụng của các nhà cung cấp đang hoạt động.

Mỗi bài tuyển dụng hiển thị các thông tin:

* Tên nhà cung cấp.
* Logo hoặc ảnh đại diện.
* Tên vị trí tuyển dụng.
* Mức lương.
* Hình thức làm việc.
* Địa điểm làm việc.
* Số lượng cần tuyển.
* Kinh nghiệm yêu cầu.
* Thời gian đăng.
* Hạn nộp hồ sơ.
* Trạng thái tuyển dụng.

Người dùng có thể:

* Xem chi tiết bài tuyển dụng.
* Tìm kiếm theo từ khóa.
* Lọc theo ngành nghề.
* Lọc theo địa điểm.
* Lọc theo mức lương.
* Lọc theo hình thức làm việc.

---

# 4. Quản lý bài tuyển dụng

Mỗi nhà cung cấp có giao diện quản lý tuyển dụng riêng.

Nhà cung cấp có thể:

* Tạo bài tuyển dụng mới.
* Chỉnh sửa bài tuyển dụng.
* Đóng hoặc mở tuyển dụng.
* Xóa bài tuyển dụng.
* Xem số lượng hồ sơ đã nộp.
* Theo dõi trạng thái tuyển dụng.

Thông tin của bài tuyển dụng gồm:

* Tiêu đề tuyển dụng.
* Mô tả công việc.
* Quyền lợi.
* Yêu cầu ứng viên.
* Kỹ năng yêu cầu.
* Mức lương.
* Số lượng cần tuyển.
* Địa điểm làm việc.
* Hình thức làm việc.
* Thời gian làm việc.
* Hạn nộp hồ sơ.
* Danh sách giấy tờ minh chứng bắt buộc (nếu có).

Ví dụ:

* CCCD.
* Chứng chỉ nghề.
* Bằng cấp.
* Giấy khám sức khỏe.
* Ảnh chân dung.

Nhà cung cấp có thể đánh dấu từng loại giấy tờ là:

* Bắt buộc.
* Không bắt buộc.

---

# 5. Người dùng ứng tuyển

Khi chọn "Ứng tuyển", hệ thống hiển thị form ứng tuyển.

Ứng viên cần nhập:

* Họ và tên.
* Ngày sinh.
* Giới tính.
* Số điện thoại.
* Email.
* Địa chỉ hiện tại.
* Kinh nghiệm làm việc.
* Giới thiệu bản thân.
* Kỹ năng.
* Mức lương mong muốn.

Nếu bài tuyển dụng yêu cầu minh chứng thì ứng viên phải tải lên đầy đủ các tài liệu tương ứng.

Hệ thống chỉ cho phép gửi hồ sơ khi:

* Đã nhập đầy đủ các trường bắt buộc.
* Đã tải đầy đủ các minh chứng bắt buộc.

Sau khi gửi thành công, hồ sơ chuyển sang trạng thái:

**Đã nộp hồ sơ**.

---

# 6. Quản lý hồ sơ ứng tuyển

Nhà cung cấp có giao diện quản lý tất cả hồ sơ.

Có thể:

* Xem thông tin ứng viên.
* Xem các minh chứng đã tải lên.
* Tải xuống hồ sơ.
* Tìm kiếm.
* Lọc theo trạng thái.

Các trạng thái hồ sơ gồm:

* Đã nộp.
* Đang xem xét.
* Hẹn phỏng vấn.
* Đã phỏng vấn.
* Trúng tuyển.
* Không đạt.
* Đã từ chối.

---

# 7. Hẹn phỏng vấn

Nếu hồ sơ đạt yêu cầu, nhà cung cấp có thể tạo lịch phỏng vấn.

Thông tin gồm:

* Ngày phỏng vấn.
* Giờ phỏng vấn.
* Địa điểm.
* Hình thức phỏng vấn (Trực tiếp hoặc Trực tuyến).
* Ghi chú.

Sau khi lưu:

Hệ thống gửi thông báo cho ứng viên qua:

* Email.
* Thông báo trên Website.

Ứng viên có thể xem lại lịch phỏng vấn trong trang quản lý hồ sơ của mình.

---

# 8. Kết quả phỏng vấn

Sau khi phỏng vấn, nhà cung cấp cập nhật kết quả.

Có hai lựa chọn:

* Trúng tuyển.
* Không đạt.

Nếu không đạt:

Hồ sơ chuyển sang trạng thái:

**Không đạt**.

Đồng thời gửi thông báo cho ứng viên.

---

# 9. Tuyển dụng thành công

Nếu ứng viên được tuyển:

Hồ sơ chuyển sang trạng thái:

**Trúng tuyển**.

Hệ thống sẽ:

* Tạo tài khoản nhân viên.
* Liên kết nhân viên với nhà cung cấp.
* Cấp quyền đăng nhập hệ thống.

Thông tin tài khoản gồm:

* Tên đăng nhập.
* Mật khẩu tạm thời.
* Hướng dẫn đổi mật khẩu lần đầu.

Thông tin này được gửi qua Email đến ứng viên.

Đồng thời gửi thông báo trên Website.

---

# 10. Thông báo

Hệ thống cần hỗ trợ hai hình thức thông báo:

## Thông báo trên Website

Thông báo khi:

* Hồ sơ đã được tiếp nhận.
* Hồ sơ đang được xem xét.
* Được mời phỏng vấn.
* Thay đổi lịch phỏng vấn.
* Trúng tuyển.
* Không đạt.

---

## Thông báo qua Email

Email được gửi trong các trường hợp:

* Xác nhận đã nhận hồ sơ.
* Thư mời phỏng vấn.
* Thông báo thay đổi lịch.
* Thông báo kết quả tuyển dụng.
* Gửi thông tin tài khoản sau khi tuyển dụng thành công.

---

# 11. Yêu cầu

* Mỗi bài tuyển dụng có thể nhận nhiều hồ sơ ứng tuyển.
* Một người dùng có thể ứng tuyển nhiều bài tuyển dụng khác nhau nhưng không được ứng tuyển nhiều lần vào cùng một bài tuyển dụng nếu hồ sơ trước vẫn đang còn hiệu lực.
* Hệ thống phải lưu toàn bộ lịch sử thay đổi trạng thái của hồ sơ ứng tuyển.
* Các minh chứng được lưu dưới dạng tệp đính kèm và liên kết với hồ sơ ứng tuyển.
* Email và thông báo trên Website được gửi tự động sau mỗi sự kiện quan trọng trong quy trình tuyển dụng.
* Thiết kế mở để trong tương lai có thể bổ sung các vòng tuyển dụng như kiểm tra tay nghề, kiểm tra trực tuyến, phỏng vấn nhiều vòng hoặc ký hợp đồng điện tử mà không cần thay đổi nhiều logic hiện tại.
