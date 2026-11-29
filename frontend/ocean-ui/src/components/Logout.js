import { queryClient } from "../config/queryClient";

// =====================================================
// AUTH STORAGE KEYS
// =====================================================

/**
 * Các key liên quan đến phiên đăng nhập.
 *
 * Chỉ xóa dữ liệu tài khoản, không xóa toàn bộ
 * localStorage để tránh mất cấu hình ứng dụng.
 */
const AUTH_STORAGE_KEYS = [
    "token",
    "user",
    "authId",
    "fullName",
    "email",
    "phone",
    "role",
    "roleDisplay",
    "userAvatar",
    "userName",
    "userRoleDisplay",
    "avatarUrl",
    "providerId",
    "profileId",
    "userLocation",
];

// =====================================================
// LOGOUT
// =====================================================

/**
 * Xử lý đăng xuất dùng chung cho toàn bộ Ocean.
 *
 * FE01 - Client-side Caching
 * FE05 - Cache Invalidation
 * FE09 - Request Cancellation
 *
 * Giữ nguyên chữ ký logout() để tương thích
 * với các component hiện tại.
 */
export const logout = () => {

    // Xóa thông tin phiên đăng nhập.
    AUTH_STORAGE_KEYS.forEach((key) => {
        localStorage.removeItem(key);
    });

    // Hủy các query đang thực hiện.
    void queryClient.cancelQueries();

    // Xóa toàn bộ cache của phiên đăng nhập cũ.
    queryClient.clear();

    // Thông báo cho các component quản lý phiên.
    window.dispatchEvent(
        new CustomEvent("ocean-auth-logout")
    );
};
