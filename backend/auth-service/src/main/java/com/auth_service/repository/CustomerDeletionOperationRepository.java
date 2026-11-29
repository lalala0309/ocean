package com.auth_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.CustomerDeletionOperation;

/**
 * Repository quản lý các thao tác xóa tài khoản khách hàng.
 *
 * Giữ nguyên kiểu khóa chính String
 * và toàn bộ cơ chế lưu trữ hiện tại.
 */
@Repository
public interface CustomerDeletionOperationRepository
        extends JpaRepository<CustomerDeletionOperation, String> {

    // ============================================================
    // 1. ĐẾM SỐ THAO TÁC XÓA TÀI KHOẢN
    // ============================================================

    /**
     * Đếm chính xác số thao tác xóa tài khoản
     * của một khách hàng.
     *
     * Giữ nguyên phương thức hiện tại.
     *
     * Chỉ sử dụng khi nghiệp vụ cần biết số lượng chính xác.
     */
    long countByCustomerId(
            Long customerId);

    // ============================================================
    // 2. KIỂM TRA TỒN TẠI THAO TÁC XÓA TÀI KHOẢN
    // ============================================================

    /**
     * Kiểm tra khách hàng đã có thao tác xóa tài khoản hay chưa.
     *
     * DB18:
     * Sử dụng existsBy khi chỉ cần kết quả boolean,
     * tránh đếm toàn bộ bản ghi phù hợp.
     *
     * Không thay thế countByCustomerId nếu nghiệp vụ
     * cần kiểm tra số lượng hoặc giới hạn số lần thao tác.
     */
    boolean existsByCustomerId(
            Long customerId);
}
