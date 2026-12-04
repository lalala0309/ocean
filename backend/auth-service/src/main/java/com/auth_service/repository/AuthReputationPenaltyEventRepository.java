package com.auth_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.AuthReputationPenaltyEvent;

/**
 * Repository quản lý sự kiện trừ điểm uy tín khách hàng.
 *
 * Khóa chính hiện tại: booking_id.
 *
 * DB01:
 * Các thao tác findById và existsById tận dụng
 * khóa chính hiện có.
 *
 * DB15:
 * Giữ nguyên khóa chính và cơ chế bảo đảm
 * tính nhất quán của sự kiện trừ điểm.
 *
 * Không thay đổi dữ liệu hoặc cơ chế xử lý trùng sự kiện.
 */
@Repository
public interface AuthReputationPenaltyEventRepository
        extends JpaRepository<AuthReputationPenaltyEvent, Long> {

    // ============================================================
    // SỬ DỤNG CÁC PHƯƠNG THỨC CÓ SẴN CỦA JPA REPOSITORY
    // ============================================================

    /*
     * Các phương thức kế thừa:
     *
     * findById(bookingId):
     * Tìm sự kiện trừ điểm theo booking.
     *
     * existsById(bookingId):
     * Kiểm tra sự kiện đã tồn tại hay chưa.
     *
     * save(entity):
     * Lưu sự kiện theo cơ chế persistence hiện tại.
     *
     * Không bổ sung truy vấn khi chưa có nhu cầu thực tế.
     */
}
