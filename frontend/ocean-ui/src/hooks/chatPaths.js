// =====================================================
// CHAT ROUTE UTILITIES
// =====================================================

/**
 * Xác định đường dẫn trang Chat theo vai trò.
 *
 * Giữ nguyên toàn bộ route hiện tại của Ocean.
 */
export function getChatPathByRole(
    role = localStorage.getItem("role")
) {
    if (role === "STAFF") {
        return "/staff/messages";
    }

    if (role === "SERVICE_PROVIDER_INDIVIDUAL") {
        return "/provider/messages-individual";
    }

    if (role === "SERVICE_PROVIDER_ORGANIZATION") {
        return "/provider/messages";
    }

    return "/user/chat";
}

/**
 * Kiểm tra đường dẫn hiện tại có phải trang Chat không.
 *
 * Hỗ trợ cả URL có dấu "/" ở cuối.
 *
 * Sử dụng cho:
 * - UserLayout
 * - ProviderLayout
 * - StaffLayout
 * - ChatToastContainer
 * - FloatingChatButton
 */
export function isChatPath(pathname) {
    const path = String(pathname || "")
        .replace(/\/+$/, "");

    return [
        "/user/chat",
        "/staff/messages",
        "/provider/messages",
        "/provider/messages-individual",
    ].includes(path);
}
