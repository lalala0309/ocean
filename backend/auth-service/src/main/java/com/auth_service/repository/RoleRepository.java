package com.auth_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.Role;

/**
 * Repository quản lý danh mục vai trò hệ thống.
 *
 * DB01:
 * Bảng roles đã có:
 * - PRIMARY KEY (role_id).
 * - UNIQUE INDEX (name).
 *
 * Không cần tạo thêm index cho tên vai trò.
 */
@Repository
public interface RoleRepository
        extends JpaRepository<Role, Long> {

    // ============================================================
    // 1. TRUY VẤN VAI TRÒ THEO TÊN
    // ============================================================

    /**
     * Tìm vai trò theo tên định danh.
     *
     * Tận dụng unique index name hiện có.
     *
     * Sử dụng trong các nghiệp vụ:
     * - Đăng ký tài khoản.
     * - Gán vai trò tài khoản.
     * - Các luồng xử lý cần tra cứu Role.
     *
     * Giữ nguyên kiểu trả về Optional.
     */
    Optional<Role> findByName(
            String name);
}
