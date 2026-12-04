package com.auth_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.AuthUser;

import jakarta.persistence.LockModeType;

@Repository
public interface AuthUserRepository extends JpaRepository<AuthUser, Long> {

    // Tra cứu và kiểm tra trùng thông tin tài khoản.
    Optional<AuthUser> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByPhone(String phone);

    boolean existsByEmailAndAuthIdNot(String email, Long authId);

    boolean existsByPhoneAndAuthIdNot(String phone, Long authId);

    /** Lấy tài khoản cùng Role để tránh truy vấn bổ sung. */
    @Query("SELECT u FROM AuthUser u LEFT JOIN FETCH u.role WHERE u.email = :email")
    Optional<AuthUser> findByEmailWithRole(@Param("email") String email);

    /** Lấy tài khoản theo ID, giữ cả trường hợp Role null. */
    @Query("SELECT u FROM AuthUser u LEFT JOIN FETCH u.role WHERE u.authId = :authId")
    Optional<AuthUser> findByAuthIdWithRole(@Param("authId") Long authId);

    /** Lấy nhiều tài khoản cùng Role trong một truy vấn. */
    @Query("SELECT u FROM AuthUser u JOIN FETCH u.role WHERE u.authId IN :authIds")
    List<AuthUser> findAllByAuthIdsWithRole(@Param("authIds") List<Long> authIds);

    /** Tương thích danh sách cũ, tránh N+1 Role. */
    @Query("SELECT u FROM AuthUser u LEFT JOIN FETCH u.role")
    List<AuthUser> findAllUsersWithRole();

    /** Phân trang tại database cho các API hỗ trợ Slice. */
    @Query("SELECT u FROM AuthUser u JOIN FETCH u.role ORDER BY u.authId DESC")
    Slice<AuthUser> findUserSliceWithRole(Pageable pageable);

    /** Lấy tọa độ theo lô, giữ nguyên thứ tự cột và hệ tọa độ. */
    @Query(value = """
            SELECT auth_id, ST_Y(location), ST_X(location)
            FROM auth_users
            WHERE auth_id IN (:authIds) AND location IS NOT NULL
            """, nativeQuery = true)
    List<Object[]> findLocationsByAuthIds(@Param("authIds") List<Long> authIds);

    /** Giữ nguyên khóa cập nhật điểm và thao tác xóa tài khoản. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT user FROM AuthUser user JOIN FETCH user.role WHERE user.authId = :authId")
    Optional<AuthUser> findByIdForUpdate(@Param("authId") Long authId);

    /** Đếm tài khoản theo vai trò và trạng thái. */
    @Query("SELECT COUNT(u) FROM AuthUser u WHERE u.role.name = :roleName AND u.status = :status")
    long countByRoleAndStatus(@Param("roleName") String roleName, @Param("status") String status);

    /** Gom các nhóm thống kê trong cùng một truy vấn. */
    @Query("""
            SELECT u.role.name, u.status, COUNT(u)
            FROM AuthUser u
            WHERE u.role.name IN :roleNames AND u.status IN :statuses
            GROUP BY u.role.name, u.status
            """)
    List<Object[]> countUsersGroupedByRoleAndStatus(
            @Param("roleNames") List<String> roleNames,
            @Param("statuses") List<String> statuses);

    // Projection cho API nội bộ: không đọc mật khẩu, tọa độ và trường dư thừa.
    interface ChatUserInfoView {
        Long getAuthId();

        String getFullName();

        String getEmail();

        String getPhone();

        String getAvatarUrl();

        String getStatus();

        String getRoleName();

        String getRoleDisplay();
    }

    interface BasicUserView {
        Long getAuthId();

        String getFullName();

        String getAvatarUrl();
    }

    /** Lấy đúng các trường DTO chat, giữ Role null bằng LEFT JOIN. */
    @Query("""
            SELECT u.authId AS authId, u.fullName AS fullName,
                   u.email AS email, u.phone AS phone,
                   u.avatarUrl AS avatarUrl, u.status AS status,
                   r.name AS roleName, r.displayName AS roleDisplay
            FROM AuthUser u LEFT JOIN u.role r
            WHERE u.authId = :authId
            """)
    Optional<ChatUserInfoView> findChatUserInfoById(@Param("authId") Long authId);

    /** Lấy ba trường cần thiết của danh sách admin theo lô. */
    @Query("""
            SELECT u.authId AS authId, u.fullName AS fullName,
                   u.avatarUrl AS avatarUrl
            FROM AuthUser u WHERE u.authId IN :authIds
            """)
    List<BasicUserView> findBasicUsersByIds(@Param("authIds") List<Long> authIds);

    /**
     * Lấy email đã lưu của tài khoản mà không tải toàn bộ Entity.
     *
     * Sử dụng cho luồng gửi OTP đặt lại mật khẩu.
     * Tận dụng unique index email hiện có.
     */
    @Query("""
            SELECT u.email
            FROM AuthUser u
            WHERE u.email = :email
            """)
    Optional<String> findEmailOnly(
            @Param("email") String email);


    /** Tìm ID tài khoản theo họ tên, cho API nội bộ. */
    @Query("""
            SELECT u.authId FROM AuthUser u
            WHERE LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    List<Long> findIdsByFullName(@Param("keyword") String keyword);


    /** Danh sách admin phân trang theo vai trò, trạng thái và từ khóa. */
    @Query(value = """
            SELECT u FROM AuthUser u JOIN FETCH u.role r
            WHERE r.name IN :roles
              AND (:status IS NULL
                   OR (:status = 'ACTIVE'
                       AND (u.status IS NULL OR u.status NOT IN ('SUSPENDED', 'BANNED')))
                   OR u.status = :status)
              AND (:keyword IS NULL
                   OR u.authId IN :extraIds
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR u.phone LIKE CONCAT('%', :keyword, '%')
                   OR LOWER(CONCAT('ncc', CAST(u.authId AS string))) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR (u.authId < 10
                       AND CONCAT('ncc0', CAST(u.authId AS string)) LIKE LOWER(CONCAT('%', :keyword, '%'))))
            """,
            countQuery = """
            SELECT COUNT(u) FROM AuthUser u JOIN u.role r
            WHERE r.name IN :roles
              AND (:status IS NULL
                   OR (:status = 'ACTIVE'
                       AND (u.status IS NULL OR u.status NOT IN ('SUSPENDED', 'BANNED')))
                   OR u.status = :status)
              AND (:keyword IS NULL
                   OR u.authId IN :extraIds
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR u.phone LIKE CONCAT('%', :keyword, '%')
                   OR LOWER(CONCAT('ncc', CAST(u.authId AS string))) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR (u.authId < 10
                       AND CONCAT('ncc0', CAST(u.authId AS string)) LIKE LOWER(CONCAT('%', :keyword, '%'))))
            """)
    org.springframework.data.domain.Page<AuthUser> searchAdminUsers(
            @Param("roles") List<String> roles,
            @Param("status") String status,
            @Param("keyword") String keyword,
            @Param("extraIds") List<Long> extraIds,
            Pageable pageable);

    /** Số tài khoản theo vai trò và trạng thái, một truy vấn. */
    @Query("""
            SELECT u.role.name, u.status, COUNT(u)
            FROM AuthUser u
            WHERE u.role.name IN :roles
            GROUP BY u.role.name, u.status
            """)
    List<Object[]> countByRolesGrouped(@Param("roles") List<String> roles);
}
