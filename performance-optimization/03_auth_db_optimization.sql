USE auth_db;

-- ============================================================
-- DB01 + DB02: INDEX OPTIMIZATION
-- Các index dưới đây là đề xuất dựa trên schema hiện tại.
-- Cần đối chiếu Repository và index thực tế trước khi chạy.
-- ============================================================

-- 1. Tối ưu tìm kiếm OTP mới nhất theo email.
CREATE INDEX idx_otp_email_created
ON password_reset_otps (email, created_at DESC);

-- 2. Tối ưu tra cứu token đặt lại mật khẩu.
CREATE INDEX idx_otp_reset_token
ON password_reset_otps (reset_token);

-- 3. Tối ưu truy vấn OTP hết hạn.
CREATE INDEX idx_otp_expires_at
ON password_reset_otps (expires_at);

-- 4. Tối ưu lọc tài khoản theo vai trò và trạng thái.
CREATE INDEX idx_auth_users_role_status
ON auth_users (role_id, status);

-- 5. Tối ưu tra cứu vi phạm đang hiệu lực của người dùng.
CREATE INDEX idx_violations_user_active_unlock
ON auth_violations (user_id, is_active, unlock_at);

-- 6. Tối ưu truy vấn lịch sử trừ điểm uy tín của khách hàng.
CREATE INDEX idx_penalty_customer_created
ON auth_reputation_penalty_events (customer_id, created_at DESC);
