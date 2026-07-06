# QUY TRÌNH NGHIỆP VỤ CHỨC NĂNG KHIẾU NẠI

Database `complaint_db` hiện có các bảng:

* complaints
* complaint_evidences
* complaint_status_histories
* admin_decisions
* complaint_penalties

Yêu cầu nghiệp vụ:

# 1. Điều kiện tạo khiếu nại

* Khách hàng chỉ được tạo khiếu nại khi đã có booking hợp lệ.
* Không cho phép khiếu nại nếu khách hàng chưa từng đặt lịch.
* Khi tạo khiếu nại, bắt buộc phải gắn với một `booking_id`.
* Chỉ cho phép khách hàng khiếu nại booking của chính mình với điều kiện đã đặt và hoàn thành đơn

# 2. Người dùng tạo khiếu nại

* Khách hàng chọn một booking cần khiếu nại.
* Người dùng nhập:

  * title
  * description
  * complaintType: FRAUD, BAD_SERVICE, NO_SHOW, OVERCHARGE, HARASSMENT, SCAM, OTHER
  * priority nếu cần: LOW, MEDIUM, HIGH, URGENT
  * hình ảnh/minh chứng nếu có

* Hệ thống tự động lấy thông tin booking, khách hàng, nhà cung cấp, nhân viên nếu có.
* Không bắt người dùng nhập lại các thông tin đã có từ booking.

# 3. Dữ liệu tự động tổng hợp khi tạo khiếu nại
   Khi tạo complaint, hệ thống gọi booking-service để lấy:

* bookingId
* customerId
* providerId
* serviceId
* packageId
* serviceName
* packageName
* scheduledTime
* status
* paymentStatus
* basePrice
* extraFee
* totalPrice
* note
* completionImageUrl
* proofImageUrls
* assigned staff nếu có từ booking_assignments

Gọi auth-service để lấy thông tin khách hàng:

* authId
* fullName
* email
* phone
* avatarUrl

Gọi provider-service để lấy thông tin nhà cung cấp:

* profileId/providerId
* userId
* providerType
* shopName
* phone
* avatarUrl
* status

Nếu providerType là SERVICE_PROVIDER_ORGANIZATION thì lấy thêm thông tin nhân viên đã được phân công:

* employeeId
* staffUserId
* staffName
* staffPhone
* assignedAt
* assignmentStatus

# 4. Trạng thái khiếu nại theo database hiện tại
   Sử dụng enum status trong bảng `complaints`:

* PENDING: Khách hàng vừa gửi khiếu nại
* WAITING_PROVIDER_RESPONSE: Đang chờ nhà cung cấp hoặc nhân viên phản hồi
* UNDER_REVIEW: Quản trị viên đang xem xét
* RESOLVED: Khiếu nại đã được xử lý
* REJECTED: Khiếu nại bị từ chối
* CLOSED: Khiếu nại đã đóng

Mapping nghiệp vụ:

* Khi khách hàng tạo khiếu nại: status = PENDING
* Sau khi hệ thống gửi yêu cầu phản hồi tới provider/staff: status = WAITING_PROVIDER_RESPONSE
* Khi admin bắt đầu xử lý: status = UNDER_REVIEW
* Khi admin xử lý xong: status = RESOLVED hoặc REJECTED
* Sau khi hoàn tất toàn bộ quy trình: có thể chuyển sang CLOSED

# 5. Luồng xử lý chính
Bước 1:
Khách hàng tạo khiếu nại từ một booking hợp lệ.

Bước 2:
Hệ thống lưu vào bảng `complaints`:

* booking_id
* customer_id
* provider_id
* complaint_type
* title
* description
* priority
* status = PENDING

Bước 3:
Nếu khách hàng upload minh chứng, lưu vào bảng `complaint_evidences`:

* complaint_id
* evidence_type
* file_url
* uploaded_at

Bước 4:
Hệ thống ghi log trạng thái vào `complaint_status_histories`.

Bước 5:
Khiếu nại được gửi tới admin và nhà cung cấp tương ứng.
Nếu nhà cung cấp là SERVICE_PROVIDER_ORGANIZATION thì khiếu nại cũng liên quan tới nhân viên đã được phân công trong booking.

Bước 6:
Admin hoặc hệ thống chuyển trạng thái sang WAITING_PROVIDER_RESPONSE để chờ nhà cung cấp/nhân viên báo cáo.

Bước 7:
Nhà cung cấp hoặc nhân viên gửi báo cáo phản hồi.


Bước 8:
Admin xem hồ sơ tổng hợp gồm:

* thông tin complaint
* thông tin booking
* thông tin customer
* thông tin provider
* thông tin staff nếu có
* minh chứng khách hàng từ complaint_evidences
* ảnh nghiệm thu booking từ booking_proof_images
* báo cáo phản hồi của provider/staff
* lịch sử trạng thái từ complaint_status_histories

Bước 9:
Admin đưa ra quyết định xử lý và lưu vào `admin_decisions`:

* APPROVED_COMPLAINT
* REJECTED_COMPLAINT
* REFUND_CUSTOMER
* PENALIZE_PROVIDER
* NO_VIOLATION

Bước 10:
Nếu admin phạt nhà cung cấp, lưu vào `complaint_penalties`:

* complaint_id
* provider_id
* penalty_type
* penalty_reason
* penalty_score
* start_date
* end_date
* created_by

Bước 11:
Cập nhật trạng thái complaint thành RESOLVED hoặc REJECTED.
Ghi log vào `complaint_status_histories`.

# 6. Database hiện tại cần dùng

Bảng `complaints`:

* complaint_id
* booking_id
* customer_id
* provider_id
* complaint_type
* title
* description
* status
* priority
* created_at
* updated_at
* resolved_at

Bảng `complaint_evidences`:

* evidence_id
* complaint_id
* evidence_type
* file_url
* uploaded_at

Bảng `complaint_status_histories`:

* history_id
* complaint_id
* old_status
* new_status
* changed_by
* note
* changed_at

Bảng `admin_decisions`:

* decision_id
* complaint_id
* admin_id
* decision
* decision_note
* created_at

Bảng `complaint_penalties`:

* penalty_id
* complaint_id
* provider_id
* penalty_type
* penalty_reason
* penalty_score
* start_date
* end_date
* created_by
* created_at

# 7. Bảng nên bổ sung để đủ nghiệp vụ báo cáo từ nhà cung cấp

Tạo thêm bảng `complaint_provider_reports`:

* report_id BIGINT PRIMARY KEY AUTO_INCREMENT
* complaint_id BIGINT NOT NULL
* provider_id BIGINT NOT NULL
* employee_id BIGINT NULL
* staff_user_id BIGINT NULL
* report_content TEXT NOT NULL
* reported_by BIGINT NOT NULL
* reporter_role VARCHAR(50) NOT NULL
* created_at DATETIME DEFAULT CURRENT_TIMESTAMP

Tạo thêm bảng `complaint_report_evidences`:

* report_evidence_id BIGINT PRIMARY KEY AUTO_INCREMENT
* report_id BIGINT NOT NULL
* evidence_type ENUM('IMAGE','VIDEO','DOCUMENT') NOT NULL
* file_url VARCHAR(500) NOT NULL
* uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP

# 8. API cần triển khai

Customer API:

* POST /api/complaints
  * tạo khiếu nại từ booking
  * hỗ trợ multipart nếu có upload ảnh

* GET /api/complaints/customer/{customerId}
  * lấy danh sách khiếu nại của khách hàng

* GET /api/complaints/{complaintId}
  * xem chi tiết khiếu nại

* PUT /api/complaints/{complaintId}/cancel
  * khách hàng hủy khiếu nại nếu trạng thái còn PENDING

Provider API:

* GET /api/complaints/provider/{providerId}
  * nhà cung cấp xem khiếu nại liên quan

* GET /api/complaints/provider/{providerId}/{complaintId}
  * nhà cung cấp xem chi tiết khiếu nại

* POST /api/complaints/{complaintId}/provider-report
  * nhà cung cấp gửi báo cáo phản hồi, có thể multipart kèm ảnh

Staff API:

* GET /api/complaints/staff/{staffUserId}
  * nhân viên xem khiếu nại liên quan đến booking được phân công

* GET /api/complaints/staff/{staffUserId}/{complaintId}
  * nhân viên xem chi tiết khiếu nại

* POST /api/complaints/{complaintId}/staff-report
  * nhân viên gửi báo cáo phản hồi nếu booking thuộc provider tổ chức

Admin API:

* GET /api/complaints/admin
  * admin xem toàn bộ khiếu nại

* GET /api/complaints/admin/{complaintId}
  * admin xem hồ sơ tổng hợp

* PUT /api/complaints/admin/{complaintId}/review
  * chuyển sang UNDER_REVIEW

* PUT /api/complaints/admin/{complaintId}/resolve
  * xử lý khiếu nại và lưu admin_decision

* PUT /api/complaints/admin/{complaintId}/reject
  * từ chối khiếu nại

* POST /api/complaints/admin/{complaintId}/penalty
  * tạo penalty cho provider nếu có vi phạm

* GET /api/complaints/admin/status/{status}
  * lọc theo trạng thái

* GET /api/complaints/admin/provider/{providerId}
  * lọc theo nhà cung cấp

# 9. DTO cần tạo

CreateComplaintRequest:

* bookingId
* customerId
* complaintType
* title
* description
* priority

ComplaintResponse:

* complaintId
* bookingId
* customerId
* providerId
* complaintType
* title
* description
* status
* priority
* createdAt
* updatedAt
* resolvedAt

ComplaintDetailResponse:

* complaint information
* booking information
* customer information
* provider information
* staff information nếu có
* complaint evidences
* booking proof images
* provider/staff reports
* report evidences
* status histories
* admin decisions
* penalties

ComplaintEvidenceResponse:

* evidenceId
* evidenceType
* fileUrl
* uploadedAt

ProviderReportRequest:

* complaintId
* providerId
* employeeId nullable
* staffUserId nullable
* reportContent
* reportedBy
* reporterRole

AdminResolveComplaintRequest:

* adminId
* decision
* decisionNote
* newStatus

CreatePenaltyRequest:

* providerId
* penaltyType
* penaltyReason
* penaltyScore
* startDate
* endDate
* createdBy

ComplaintStatusHistoryResponse:

* historyId
* oldStatus
* newStatus
* changedBy
* note
* changedAt

# 10. Validate nghiệp vụ

* bookingId không được null.
* title không được rỗng.
* description không được rỗng.
* complaintType phải thuộc enum hợp lệ.
* customerId trong request phải trùng customerId của booking.
* providerId lấy từ booking, không cho frontend tự truyền để tránh gian lận.
* Không cho tạo khiếu nại nếu booking không tồn tại.
* Không cho tạo khiếu nại nếu booking không thuộc customer.
* Không cho provider xem complaint không thuộc providerId của mình.
* Không cho staff xem complaint nếu staffUserId không nằm trong assignment của booking.
* Chỉ admin được tạo admin_decision và complaint_penalty.
* Khi cập nhật status phải ghi vào complaint_status_histories.
* Khi RESOLVED hoặc REJECTED thì cập nhật resolved_at.

# 11. Phân quyền

* CUSTOMER:
  * tạo khiếu nại
  * xem khiếu nại của chính mình
  * hủy khiếu nại nếu còn PENDING

* PROVIDER:
  * xem khiếu nại liên quan providerId
  * gửi báo cáo phản hồi

* STAFF:
  * xem khiếu nại liên quan booking được phân công
  * gửi báo cáo phản hồi

* ADMIN:
  * xem toàn bộ khiếu nại
  * xử lý khiếu nại
  * tạo quyết định
  * tạo penalty nếu cần

# 12. Frontend cần có

Khách hàng:

* Trong trang lịch sử booking, hiển thị nút “Khiếu nại” với booking hợp lệ.
* Trang/form tạo khiếu nại:

  * chọn booking hoặc nhận bookingId từ trang lịch sử
  * title
  * complaintType
  * priority
  * description
  * upload minh chứng
* Trang danh sách khiếu nại của tôi.
* Trang chi tiết khiếu nại hiển thị:

  * trạng thái
  * thông tin booking
  * nội dung khiếu nại
  * minh chứng
  * phản hồi provider/staff
  * kết quả xử lý admin

Nhà cung cấp:

* Trang danh sách khiếu nại liên quan.
* Trang chi tiết khiếu nại.
* Form gửi báo cáo phản hồi, upload minh chứng.

Nhân viên:

* Trang danh sách khiếu nại liên quan đến đơn mình phụ trách.
* Trang chi tiết khiếu nại.
* Form gửi báo cáo phản hồi.

Admin:

* Dashboard quản lý khiếu nại.
* Bộ lọc theo status, providerId, customerId, ngày tạo.
* Trang chi tiết hồ sơ khiếu nại tổng hợp.
* Form xử lý:

  * chọn decision
  * nhập decisionNote
  * chọn có tạo penalty hay không
  * nhập thông tin penalty nếu có
