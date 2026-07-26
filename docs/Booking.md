# QUY TRÌNH BOOKING

Các service hiện có:

* Authentication Service
* Booking Service
* Provider Service
* Service Service

---

## 1. Thông tin Booking

Booking đã lưu đầy đủ các thông tin sau:

* Customer
* Provider
* Service
* Service Package
* Scheduled Time
* Note
* Base Price
* Extra Fee
* Total Price
* Payment Method
* Latitude
* Longitude

Lưu ý:

Booking **không lưu địa chỉ dạng text**, chỉ lưu tọa độ (latitude, longitude).

Nhà cung cấp sẽ sử dụng tọa độ này để map.

---

## 2. PaymentStatus

`PaymentStatus` dùng để quản lý trạng thái thanh toán của Booking và hoạt động **độc lập** với `BookingStatus`.

Điều này có nghĩa là một Booking có thể đã hoàn thành nhưng vẫn chưa thanh toán (ví dụ thanh toán tiền mặt), hoặc đã thanh toán trước khi dịch vụ được thực hiện (ví dụ thanh toán qua VNPay).

Các trạng thái thanh toán gồm:

### UNPAID

Đơn hàng chưa được thanh toán.

Đây là trạng thái mặc định sau khi khách hàng tạo Booking nếu chưa phát sinh giao dịch thanh toán.

Ví dụ:

* Khách chọn thanh toán tiền mặt (COD).
* Khách chưa thực hiện thanh toán trực tuyến.

---

### PENDING_PAYMENT

Hệ thống đang chờ kết quả thanh toán.

Trạng thái này thường xuất hiện khi khách hàng đã khởi tạo giao dịch thanh toán trực tuyến nhưng giao dịch vẫn chưa hoàn tất hoặc chưa nhận được kết quả từ cổng thanh toán.

Ví dụ:

* Khách đã chuyển sang VNPay.
* Khách đang thực hiện thanh toán qua ví điện tử.
* Hệ thống đang chờ callback từ cổng thanh toán.

---

### PAID

Thanh toán đã thành công.

Hệ thống đã xác nhận khách hàng hoàn tất việc thanh toán và số tiền đã được ghi nhận.

Trạng thái này có thể được cập nhật:

* Sau khi thanh toán trực tuyến thành công.
* Sau khi nhân viên xác nhận đã thu tiền mặt từ khách hàng (COD).

---

### FAILED

Thanh toán thất bại.

Giao dịch không thành công hoặc bị hủy trong quá trình thanh toán.

Một số nguyên nhân có thể gồm:

* Khách hủy giao dịch.
* Giao dịch bị từ chối.
* Thanh toán quá thời gian quy định.
* Lỗi từ cổng thanh toán.

Sau khi thất bại, khách hàng có thể được phép thực hiện thanh toán lại tùy theo chính sách của hệ thống.

---

### REFUNDED

Khoản thanh toán đã được hoàn lại cho khách hàng.

Trạng thái này được sử dụng khi hệ thống hoặc quản trị viên thực hiện hoàn tiền sau khi khách hàng đã thanh toán.

Ví dụ:

* Booking bị hủy sau khi khách đã thanh toán.
* Dịch vụ không thể thực hiện.
* Có tranh chấp và hệ thống quyết định hoàn tiền.
* Hoàn tiền theo chính sách chăm sóc khách hàng.

---

## 3. BookingStatus

Booking được quản lý theo mô hình **State Machine**, không cho phép cập nhật trạng thái tùy ý.

Sử dụng các trạng thái sau:

* PENDING
* CONFIRMED
* ASSIGNED
* ON_THE_WAY
* ARRIVAL_CONFIRMING
* ARRIVED
* START_WORK_CONFIRMING
* IN_PROGRESS
* COMPLETION_CONFIRMING
* COMPLETED
* REJECTED
* CANCELLED

# Giải thích các trạng thái của Booking

## PENDING

Đây là trạng thái đầu tiên của Booking sau khi khách hàng tạo đơn thành công. Đơn đang chờ nhà cung cấp xem thông tin và quyết định **đồng ý** hoặc **từ chối** nhận đơn. Trong giai đoạn này, Booking chưa được phân công nhân viên và chưa có bất kỳ hoạt động xử lý nào.

---

## CONFIRMED

Nhà cung cấp đã đồng ý nhận Booking.

* Đối với nhà cung cấp cá nhân (INDIVIDUAL), đây là bước xác nhận trước khi bắt đầu di chuyển đến vị trí khách hàng.
* Đối với nhà cung cấp dạng công ty (COMPANY), đây là bước xác nhận trước khi phân công nhân viên thực hiện dịch vụ.

---

## ASSIGNED

Chỉ áp dụng đối với nhà cung cấp dạng công ty.

Sau khi xác nhận nhận đơn, quản lý hoặc hệ thống sẽ lựa chọn và phân công một nhân viên cụ thể thực hiện Booking. Khi việc phân công hoàn tất, Booking chuyển sang trạng thái này trước khi nhân viên bắt đầu di chuyển.

---

## ON_THE_WAY

Nhà cung cấp (đối với cá nhân) hoặc nhân viên được phân công (đối với công ty) đã bắt đầu di chuyển đến vị trí của khách hàng.

Thời điểm bắt đầu di chuyển được lưu lại để phục vụ việc thống kê thời gian phản hồi và thời gian di chuyển.

---

## ARRIVAL_CONFIRMING

Nhà cung cấp đã đến vị trí của khách hàng và xác nhận "Đã đến nơi". Hệ thống sẽ chờ khách hàng xác nhận nhà cung cấp đã đến.

Chỉ khi cả hai bên đều xác nhận thì Booking mới được chuyển sang trạng thái **ARRIVED**.

Trạng thái này giúp hạn chế tranh chấp về việc nhà cung cấp đã có mặt hay chưa.

---

## ARRIVED

Hai bên đã xác nhận gặp nhau tại địa điểm thực hiện dịch vụ.

Hệ thống ghi nhận thời điểm đến nơi để phục vụ thống kê thời gian di chuyển và thời gian chờ trước khi bắt đầu công việc.

Tại thời điểm này dịch vụ vẫn chưa được tính là bắt đầu thực hiện.

---

## START_WORK_CONFIRMING

Sau khi đã gặp nhau, nhà cung cấp và khách hàng cần cùng xác nhận bắt đầu thực hiện dịch vụ.

Việc bổ sung trạng thái này giúp xác định chính xác thời điểm bắt đầu công việc, tránh trường hợp nhà cung cấp đã đến nhưng khách hàng vẫn đang chuẩn bị hoặc cần trao đổi thêm trước khi thực hiện.

Chỉ khi cả hai cùng xác nhận thì Booking mới chuyển sang trạng thái **IN_PROGRESS**.

---

## IN_PROGRESS

Dịch vụ đang được thực hiện.

Hệ thống ghi nhận thời điểm bắt đầu thực hiện để tính thời gian làm việc thực tế. Trong giai đoạn này, nhà cung cấp đang tiến hành toàn bộ nội dung của gói dịch vụ mà khách hàng đã đặt.

---

## COMPLETION_CONFIRMING

Nhà cung cấp đã hoàn thành công việc và gửi yêu cầu nghiệm thu.

Trong giai đoạn này:

* Nhà cung cấp có thể tải lên hình ảnh nghiệm thu.
* Khách hàng có thể tải lên hình ảnh đối chiếu (nếu cần).
* Khách hàng kiểm tra kết quả thực hiện trước khi xác nhận hoàn thành.

Booking chỉ được chuyển sang trạng thái **COMPLETED** khi khách hàng xác nhận nghiệm thu thành công.

---

## COMPLETED

Khách hàng đã xác nhận công việc hoàn thành.

Booking kết thúc thành công và hệ thống tiếp tục xử lý các nghiệp vụ sau dịch vụ như:

* cập nhật trạng thái thanh toán;
* cho phép khách hàng đánh giá nhà cung cấp;
* thống kê doanh thu;
* thống kê hiệu suất làm việc;
* lưu trữ lịch sử Booking.

---

## REJECTED

Nhà cung cấp từ chối nhận Booking.

Hệ thống sẽ lưu lý do từ chối (nếu có), đồng thời ghi lại lịch sử thay đổi trạng thái để phục vụ việc theo dõi và kiểm tra sau này.

Booking ở trạng thái này sẽ không được tiếp tục xử lý.

---

## CANCELLED

Booking bị hủy trước khi hoàn thành.

Việc hủy có thể được thực hiện bởi:

* Khách hàng.
* Nhà cung cấp (nếu chính sách hệ thống cho phép).
* Quản trị viên.

Khi Booking bị hủy, hệ thống sẽ ghi nhận thời điểm hủy, người thực hiện hủy và lý do hủy (nếu có), đồng thời xử lý các nghiệp vụ liên quan như hoàn tiền hoặc cập nhật lịch sử.



Mọi thay đổi trạng thái đều phải:

* kiểm tra trạng thái hiện tại;
* kiểm tra trạng thái kế tiếp có hợp lệ;
* ghi BookingStatusLog;
* thực hiện trong cùng một Transaction.

---

## 4. Luồng xử lý đặt dịch vụ theo logic hiện tại của project

### Bước 1. Khách hàng tạo Booking

Khi khách hàng đặt dịch vụ, hệ thống tạo một Booking mới với các thông tin cơ bản:

* khách hàng
* nhà cung cấp
* dịch vụ và gói dịch vụ
* thời gian dự kiến
* vị trí đặt dịch vụ (tọa độ latitude/longitude)
* giá và phương thức thanh toán

Booking được tạo ban đầu với trạng thái:

* status = PENDING
* paymentStatus = UNPAID

Đây là bước khởi tạo cho cả hai luồng: đặt đơn cho nhà cung cấp cá nhân và đặt đơn cho nhà cung cấp tổ chức.

---

### Bước 2. Nhà cung cấp xác nhận Booking

Sau khi khách hàng tạo đơn, nhà cung cấp mở chi tiết Booking và chọn một trong hai hành động:

* Accept → chấp nhận đơn
* Reject → từ chối đơn

Nếu chọn Reject:

* Booking chuyển sang trạng thái REJECTED

Nếu chọn Accept:

* Booking chuyển sang trạng thái CONFIRMED
* Hệ thống tiếp tục kiểm tra loại nhà cung cấp để quyết định bước tiếp theo

---

## 5. Luồng đặt đơn cho nhà cung cấp cá nhân (INDIVIDUAL)

Đây là luồng dành cho nhà cung cấp là cá nhân, ví dụ chủ cửa hàng trực tiếp làm dịch vụ.

Quy trình:

1. Khách hàng tạo Booking ở trạng thái PENDING.
2. Nhà cung cấp cá nhân xem đơn và chọn Accept.
3. Booking chuyển sang CONFIRMED.
4. Nếu nhà cung cấp chưa có Booking đang hoạt động thì đơn được phép tiếp tục.
5. Booking chuyển tiếp sang ON_THE_WAY.
6. Từ đây, chính nhà cung cấp cá nhân là người thực hiện các bước tiếp theo: đến nơi, bắt đầu làm việc, hoàn thành công việc.

Ràng buộc quan trọng:

* Một nhà cung cấp cá nhân chỉ được xử lý một Booking đang hoạt động tại một thời điểm.
* Nếu đã có Booking ở các trạng thái CONFIRMED, ON_THE_WAY, ARRIVAL_CONFIRMING, ARRIVED, START_WORK_CONFIRMING, IN_PROGRESS hoặc COMPLETION_CONFIRMING thì không được nhận thêm booking mới.

---

## 6. Luồng đặt đơn cho nhà cung cấp tổ chức (ORGANIZATION)

Đây là luồng dành cho nhà cung cấp có nhiều nhân viên, ví dụ cửa hàng hoặc đơn vị có đội ngũ thực hiện dịch vụ.

Quy trình:

1. Khách hàng tạo Booking ở trạng thái PENDING.
2. Nhà cung cấp tổ chức xem đơn và chọn Accept.
3. Booking chuyển sang CONFIRMED.
4. Quản lý hoặc hệ thống phân công một nhân viên thực hiện booking.
5. Nếu nhân viên được phân công đang bận hoặc số booking đang hoạt động đã vượt giới hạn thì việc tiếp nhận bị từ chối.
6. Nếu phân công thành công thì Booking chuyển sang ASSIGNED và sau đó sang ON_THE_WAY.
7. Từ đây, chỉ nhân viên được phân công mới có quyền thực hiện các bước tiếp theo như xác nhận đã đến nơi, bắt đầu làm việc và hoàn thành công việc.

Ràng buộc quan trọng:

* Số Booking đang xử lý đồng thời không được vượt quá năng lực nhân sự hoạt động của tổ chức.
* Hệ thống cần kiểm tra tình trạng nhân viên active và số Booking đang hoạt động trước khi tiếp nhận đơn mới.

---

## 7. Xác nhận đến nơi

Khi nhân viên đến vị trí khách hàng, Booking không chuyển ngay sang ARRIVED.

Cần có xác nhận của cả hai bên.

Provider xác nhận:

"Đã đến nơi"

Customer xác nhận:

"Nhà cung cấp đã đến"

Khi cả hai đều xác nhận:

Booking chuyển sang:

ARRIVED

Đồng thời lưu thời điểm đến nơi.

---

## 8. Xác nhận bắt đầu thực hiện

Sau khi ARRIVED, công việc chưa bắt đầu ngay.

Hai bên cần xác nhận bắt đầu thực hiện.

Provider xác nhận:

"Bắt đầu thực hiện"

Customer xác nhận:

"Đồng ý bắt đầu"

Khi cả hai cùng xác nhận:

Booking chuyển sang:

IN_PROGRESS

Đồng thời lưu thời điểm bắt đầu thực hiện.

---

## 9. Hoàn thành công việc

Sau khi thực hiện xong, Provider chọn:

"Hoàn thành công việc"

Booking chuyển sang:

COMPLETION_CONFIRMING

Trong giai đoạn này:

* Provider có thể tải ảnh nghiệm thu.
* Customer có thể tải ảnh đối chiếu.

Sau khi Customer xác nhận:

Booking chuyển sang:

COMPLETED

Sau đó cập nhật PaymentStatus tương ứng.

---

## 10. Thời gian cần lưu

Booking cần lưu các mốc thời gian sau:

* acceptedAt
* assignedAt
* departedAt
* arrivedAt
* startedAt
* completedAt

Các dữ liệu này dùng để thống kê:

* Thời gian phản hồi.
* Thời gian di chuyển.
* Thời gian chờ.
* Thời gian thực hiện dịch vụ.
* Tổng thời gian xử lý Booking.

---

## 11. BookingStatusLog

Hệ thống đã có bảng BookingStatusLog.

Mỗi lần thay đổi BookingStatus phải lưu:

* oldStatus
* newStatus
* changedBy
* note
* changedAt

Không được phép cập nhật BookingStatus mà không ghi log.

---

## 12. API lấy chi tiết Booking

Thiết kế API:

GET /provider/bookings/{bookingId}

API phải trả về toàn bộ dữ liệu cần thiết để giao diện không phải gọi thêm API khác.

Bao gồm:

### Booking

* bookingId
* status
* paymentStatus
* scheduledTime
* note
* basePrice
* extraFee
* totalPrice
* latitude
* longitude

### Customer

* customerId
* customerName
* customerAvatar
* customerPhone

### Provider

* providerId
* providerName
* providerAvatar
* providerPhone

### Service

* serviceId
* serviceName
* serviceImage
* shortDescription
* description
* steps
* notes
* policy
* condition
* serviceImages

### Package

* packageId
* packageName
* packageDescription
* durationMinutes
* packagePrice
* packageImages

---

## 13. API nhận Booking

POST /provider/bookings/{bookingId}/accept

API phải:

* kiểm tra Booking tồn tại;
* kiểm tra trạng thái hiện tại là PENDING;
* kiểm tra quyền của Provider;
* kiểm tra giới hạn nhận Booking theo loại Provider;
* cập nhật BookingStatus;
* ghi BookingStatusLog;
* trả về dữ liệu Booking mới nhất.

---

## 14. API từ chối Booking

POST /provider/bookings/{bookingId}/reject

API phải:

* kiểm tra Booking tồn tại;
* kiểm tra trạng thái hiện tại là PENDING;
* cập nhật trạng thái REJECTED;
* lưu lý do từ chối;
* ghi BookingStatusLog.

---
---

# 15. Tự động hủy Booking chưa được xác nhận

Để tránh tình trạng Booking chờ quá lâu làm ảnh hưởng đến khả năng nhận đơn của các nhà cung cấp khác, hệ thống áp dụng cơ chế tự động hủy đối với các Booking chưa được xác nhận.

Sau khi khách hàng tạo Booking thành công, đơn sẽ ở trạng thái **PENDING** và chờ nhà cung cấp phản hồi.

Nếu sau **10 phút** kể từ thời điểm tạo Booking mà nhà cung cấp vẫn chưa thực hiện một trong hai hành động sau:

- Đồng ý nhận đơn.
- Từ chối nhận đơn.

thì hệ thống sẽ tự động cập nhật trạng thái Booking thành:

**CANCELLED**

Việc hủy được thực hiện tự động bởi hệ thống theo quy định và không cần sự can thiệp của người dùng hoặc nhà cung cấp.

Đồng thời hệ thống sẽ:

- Cập nhật trạng thái Booking thành **CANCELLED**.
- Ghi lịch sử thay đổi trạng thái với người thực hiện là **SYSTEM**.
- Gửi thông báo cho khách hàng rằng đơn đã hết thời gian chờ xác nhận.
- Gửi thông báo cho nhà cung cấp biết Booking đã bị hủy tự động.
- Nếu Booking đã phát sinh giao dịch thanh toán trực tuyến, hệ thống sẽ thực hiện quy trình xử lý thanh toán theo chính sách hiện hành (hoàn tiền hoặc cập nhật trạng thái thanh toán tương ứng).

Việc tự động hủy giúp:

- Tránh Booking bị treo quá lâu.
- Giảm thời gian chờ của khách hàng.
- Tăng khả năng phân phối Booking cho các nhà cung cấp khác.
- Đảm bảo quy trình xử lý Booking diễn ra liên tục và minh bạch.
