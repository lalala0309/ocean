package com.auth_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.AuthViolation;

/**
 * Repository quản lý dữ liệu vi phạm tài khoản.
 *
 * Tận dụng composite index:
 * idx_violations_user_active_unlock
 * (user_id, is_active, unlock_at).
 */
@Repository
public interface AuthViolationRepository
        extends JpaRepository<AuthViolation, Long> {

    // ============================================================
    // 1. LẤY DANH SÁCH VI PHẠM ĐANG HIỆU LỰC
    // ============================================================

    /**
     * Tìm danh sách vi phạm thỏa mãn đồng thời:
     *
     * - Thuộc đúng tài khoản.
     * - isActive = true.
     * - unlockAt > thời điểm hiện tại.
     *
     * DB01 - DB02:
     * Điều kiện truy vấn phù hợp với composite index
     * user_id, is_active, unlock_at.
     *
     * Sử dụng khi nghiệp vụ cần đọc chi tiết vi phạm.
     *
     * Giữ nguyên toàn bộ điều kiện truy vấn cũ.
     */
    List<AuthViolation> findByUser_AuthIdAndIsActiveTrueAndUnlockAtAfter(
            Long userId,
            LocalDateTime now);

    // ============================================================
    // 2. KIỂM TRA VI PHẠM ĐANG HIỆU LỰC
    // ============================================================

    /**
     * Kiểm tra tài khoản có vi phạm đang hiệu lực hay không.
     *
     * DB18:
     * Chỉ kiểm tra sự tồn tại thay vì tải toàn bộ
     * danh sách AuthViolation.
     *
     * Giữ nguyên các điều kiện:
     * - Đúng tài khoản.
     * - Đang hiệu lực.
     * - Chưa đến thời điểm mở khóa.
     *
     * Chỉ sử dụng khi Service cần kết quả boolean,
     * không cần nội dung chi tiết của vi phạm.
     */
    boolean existsByUser_AuthIdAndIsActiveTrueAndUnlockAtAfter(
            Long userId,
            LocalDateTime now);
}
