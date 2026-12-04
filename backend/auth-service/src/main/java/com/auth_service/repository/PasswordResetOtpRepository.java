package com.auth_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.PasswordResetOtp;

/**
 * Repository quản lý OTP đặt lại mật khẩu.
 *
 * Nguyên tắc:
 * - Chỉ lấy OTP phù hợp mới nhất.
 * - Không tải toàn bộ lịch sử OTP.
 * - Không cache OTP hoặc reset token.
 * - Giữ nguyên điều kiện xác thực hiện tại.
 */
@Repository
public interface PasswordResetOtpRepository
        extends JpaRepository<PasswordResetOtp, Long> {

    // ============================================================
    // 1. TÌM OTP PHỤC VỤ XÁC THỰC
    // ============================================================

    /**
     * Tìm OTP mới nhất thỏa mãn:
     *
     * - Đúng địa chỉ email.
     * - Đúng mã OTP.
     * - Chưa được sử dụng.
     *
     * BE06 - DB07:
     * findTopBy giới hạn kết quả lấy từ database.
     *
     * DB01 - DB02:
     * Có thể tận dụng composite index:
     * idx_otp_email_created (email, created_at DESC).
     *
     * Điều kiện hết hạn tiếp tục được xử lý
     * theo nghiệp vụ Service hiện tại.
     */
    Optional<PasswordResetOtp> findTopByEmailAndOtpCodeAndUsedFalseOrderByCreatedAtDesc(
            String email,
            String otpCode);

    // ============================================================
    // 2. TÌM OTP PHỤC VỤ ĐẶT LẠI MẬT KHẨU
    // ============================================================

    /**
     * Tìm bản ghi OTP mới nhất thỏa mãn:
     *
     * - Đúng địa chỉ email.
     * - Đúng reset token.
     * - Đã được xác thực.
     * - Chưa được sử dụng.
     *
     * DB01:
     * Có thể tận dụng index idx_otp_reset_token
     * hoặc idx_otp_email_created tùy execution plan.
     *
     * BE06 - DB07:
     * Chỉ lấy một bản ghi thay vì toàn bộ danh sách.
     *
     * Giữ nguyên điều kiện xác thực và thứ tự truy vấn.
     */
    Optional<PasswordResetOtp> findTopByEmailAndResetTokenAndVerifiedTrueAndUsedFalseOrderByCreatedAtDesc(
            String email,
            String resetToken);
}
