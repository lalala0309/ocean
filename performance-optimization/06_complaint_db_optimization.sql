USE complaint_db;

-- ĐỀ XUẤT - CHỜ PHÊ DUYỆT. Chỉ index non-unique.

-- complaints: findByBookingId, existsByBookingId
CREATE INDEX idx_cmp_booking ON complaints (booking_id);

-- complaints: findByCustomerIdOrderByCreatedAtDesc, kiểm tra xóa tài khoản
CREATE INDEX idx_cmp_customer_created ON complaints (customer_id, created_at);

-- complaints: danh sách của provider (lọc status, sắp xếp created_at)
CREATE INDEX idx_cmp_provider_status_created ON complaints (provider_id, status, created_at);

-- complaints: danh sách của nhân viên
CREATE INDEX idx_cmp_staff_status_created ON complaints (staff_user_id, status, created_at);

-- complaints: admin lọc theo trạng thái
CREATE INDEX idx_cmp_status_created ON complaints (status, created_at);

-- complaint_notification_outbox: worker chạy mỗi 5 giây
CREATE INDEX idx_cno_status_retry_created ON complaint_notification_outbox (status, next_retry_at, created_at);
CREATE INDEX idx_cno_status_claimed ON complaint_notification_outbox (status, claimed_at);

-- ROLLBACK:
-- DROP INDEX idx_cmp_booking ON complaints;
-- DROP INDEX idx_cmp_customer_created ON complaints;
-- DROP INDEX idx_cmp_provider_status_created ON complaints;
-- DROP INDEX idx_cmp_staff_status_created ON complaints;
-- DROP INDEX idx_cmp_status_created ON complaints;
-- DROP INDEX idx_cno_status_retry_created ON complaint_notification_outbox;
-- DROP INDEX idx_cno_status_claimed ON complaint_notification_outbox;