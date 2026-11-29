package com.auth_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.AuthUser;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;

@Repository
public interface AuthUserRepository
        extends JpaRepository<AuthUser, Long> {
    /**
     * Tìm user theo email
     * SELECT * FROM auth_user WHERE email = ?
     * Trả về Optional:
     * - Có user: trả về AuthUser
     * - Không có: trả về Optional.empty()
     */
    Optional<AuthUser> findByEmail(String email);

    /**
     * Kiểm tra email đã tồn tại chưa
     */
    boolean existsByEmail(String email);

    // Kiểm tra email trùng với user khác (trừ chính mình)
    boolean existsByEmailAndAuthIdNot(String email, Long authId);

    // Kiểm tra phone trùng với user khác (trừ chính mình)
    boolean existsByPhoneAndAuthIdNot(String phone, Long authId);

    @Query("SELECT u FROM AuthUser u JOIN FETCH u.role WHERE u.email = :email")
    Optional<AuthUser> findByEmailWithRole(@Param("email") String email);

    boolean existsByPhone(String phone);

    // Tìm vị trí, authId
    @Query(value = """
                    SELECT
                    auth_id,
                    ST_Y(location),
                    ST_X(location)
                    FROM auth_users
                    WHERE auth_id IN (:authIds)
                    AND location IS NOT NULL
            """, nativeQuery = true)
    List<Object[]> findLocationsByAuthIds(@Param("authIds") List<Long> authIds);

    // Khóa bn ghi khách khi cập nhật điểm
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT user
            FROM AuthUser user
            JOIN FETCH user.role
            WHERE user.authId = :authId
            """)
    Optional<AuthUser> findByIdForUpdate(
            @Param("authId") Long authId);


    // Đếm tài khoản theo vai trò và trạng thái (dùng cho dashboard admin).
    @Query("""
            SELECT COUNT(u)
            FROM AuthUser u
            WHERE u.role.name = :roleName
              AND u.status = :status
            """)
    long countByRoleAndStatus(
            @Param("roleName") String roleName,
            @Param("status") String status);
}
