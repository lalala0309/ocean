import apiClient, { authHeaders } from "./apiClient";

// =====================================================
// PAGINATION CONFIGURATION
// =====================================================

// Số phòng chat mặc định trong mỗi lần tải.
const DEFAULT_ROOM_PAGE_SIZE = 20;

// Số tin nhắn mặc định trong mỗi lần tải.
const DEFAULT_MESSAGE_PAGE_SIZE = 15;


// =====================================================
// CHAT ROOMS
// =====================================================

/**
 * Tạo hoặc mở phòng chat nội bộ cửa hàng.
 */
export const createInternalStoreRoom = (token, data) => {
    return apiClient.post(
        "/api/chat/rooms/internal-store",
        data,
        {
            headers: authHeaders(token),
        }
    );
};

/**
 * Tạo hoặc mở phòng chat giữa cửa hàng và khách hàng.
 */
export const createStoreCustomerRoom = (token, data) => {
    return apiClient.post(
        "/api/chat/rooms/store-customer",
        data,
        {
            headers: authHeaders(token),
        }
    );
};

/**
 * Tạo hoặc mở phòng chat giữa chủ cửa hàng và nhân viên.
 */
export const createOwnerStaffRoom = (token, data) => {
    return apiClient.post(
        "/api/chat/rooms/owner-staff",
        data,
        {
            headers: authHeaders(token),
        }
    );
};

/**
 * Tạo hoặc mở phòng chat giữa nhân viên và khách hàng
 * thuộc một booking.
 */
export const createBookingStaffCustomerRoom = (token, data) => {
    return apiClient.post(
        "/api/chat/rooms/booking-staff-customer",
        data,
        {
            headers: authHeaders(token),
        }
    );
};

/**
 * Lấy danh sách phòng chat theo API cũ.
 *
 * Giữ lại để tương thích với các component hiện tại.
 *
 * FE09:
 * Hỗ trợ hủy request thông qua AbortSignal.
 */
export const getMyChatRooms = (
    token,
    userId,
    signal
) => {
    return apiClient.get(
        "/api/chat/rooms/my",
        {
            headers: authHeaders(token),
            params: {
                userId,
            },
            signal,
        }
    );
};

/**
 * Lấy danh sách phòng chat theo từng trang.
 *
 * FE19:
 * Chỉ tải 20 phòng chat mỗi lần.
 *
 * FE09:
 * Cho phép TanStack Query hủy request cũ.
 *
 * Response:
 * {
 *     rooms: [],
 *     page: 0,
 *     size: 20,
 *     hasMore: false
 * }
 */
export const getMyChatRoomsPage = (
    token,
    userId,
    page = 0,
    size = DEFAULT_ROOM_PAGE_SIZE,
    signal
) => {
    return apiClient.get(
        "/api/chat/rooms/my/page",
        {
            headers: authHeaders(token),
            params: {
                userId,
                page,
                size,
            },
            signal,
        }
    );
};


// =====================================================
// CHAT MESSAGES
// =====================================================

/**
 * Gửi tin nhắn văn bản thông qua REST API.
 *
 * Không tự động retry để tránh gửi trùng tin nhắn.
 */
export const sendChatMessage = (
    token,
    roomId,
    data
) => {
    return apiClient.post(
        `/api/chat/rooms/${roomId}/messages`,
        data,
        {
            headers: authHeaders(token),
        }
    );
};

/**
 * Lấy toàn bộ lịch sử tin nhắn theo API cũ.
 *
 * Giữ lại để tương thích với code hiện tại.
 * Các component tối ưu sẽ chuyển sang API phân trang.
 *
 * FE09:
 * Hỗ trợ hủy request khi chuyển phòng chat.
 */
export const getRoomMessages = (
    token,
    roomId,
    userId,
    signal
) => {
    return apiClient.get(
        `/api/chat/rooms/${roomId}/messages`,
        {
            headers: authHeaders(token),
            params: {
                userId,
            },
            signal,
        }
    );
};

/**
 * Lấy lịch sử tin nhắn bằng Cursor Pagination.
 *
 * FE19:
 * - Lần đầu chỉ tải 15 tin nhắn mới nhất.
 * - Khi cuộn lên mới tải tin nhắn cũ hơn.
 *
 * FE09:
 * Hủy request không còn cần thiết khi chuyển phòng.
 *
 * Response:
 * {
 *     messages: [],
 *     hasMore: false,
 *     nextBeforeMessageId: null
 * }
 */
export const getRoomMessagesPage = (
    token,
    roomId,
    userId,
    beforeMessageId = null,
    size = DEFAULT_MESSAGE_PAGE_SIZE,
    signal
) => {
    const params = {
        userId,
        size,
    };

    // Chỉ truyền cursor khi cần tải tin nhắn cũ hơn.
    if (beforeMessageId) {
        params.beforeMessageId = beforeMessageId;
    }

    return apiClient.get(
        `/api/chat/rooms/${roomId}/messages/page`,
        {
            headers: authHeaders(token),
            params,
            signal,
        }
    );
};


// =====================================================
// MESSAGE READ STATUS
// =====================================================

/**
 * Đánh dấu phòng chat là đã đọc.
 *
 * Giữ nguyên request body và API hiện tại.
 *
 * Việc chống gọi request trùng sẽ được thực hiện
 * tại tầng hook hoặc component.
 */
export const markRoomAsRead = (
    token,
    roomId,
    userId
) => {
    return apiClient.post(
        `/api/chat/rooms/${roomId}/read`,
        {
            userId,
        },
        {
            headers: authHeaders(token),
        }
    );
};


// =====================================================
// MESSAGE REVOKE / DELETE
// =====================================================

/**
 * Thu hồi tin nhắn.
 */
export const revokeMessage = (
    token,
    messageId,
    userId
) => {
    return apiClient.put(
        `/api/chat/messages/${messageId}/revoke`,
        null,
        {
            headers: authHeaders(token),
            params: {
                userId,
            },
        }
    );
};

/**
 * Xóa tin nhắn theo nghiệp vụ hiện tại.
 */
export const deleteMessage = (
    token,
    messageId,
    userId
) => {
    return apiClient.delete(
        `/api/chat/messages/${messageId}`,
        {
            headers: authHeaders(token),
            params: {
                userId,
            },
        }
    );
};


// =====================================================
// IMAGE MESSAGES
// =====================================================

/**
 * Gửi tin nhắn chứa một hoặc nhiều hình ảnh.
 *
 * Giữ nguyên:
 * - Multipart FormData.
 * - Tên trường files.
 * - senderId.
 * - replyToMessageId.
 * - Cơ chế upload hiện tại.
 */
export const uploadChatImages = async (
    token,
    roomId,
    senderId,
    files,
    replyToMessageId = null
) => {
    const formData = new FormData();

    // Gom các hình ảnh vào cùng một request.
    files.forEach((file) => {
        formData.append("files", file);
    });

    const params = {
        senderId,
    };

    // Hỗ trợ gửi hình ảnh kèm trả lời tin nhắn.
    if (replyToMessageId) {
        params.replyToMessageId = replyToMessageId;
    }

    return apiClient.post(
        `/api/chat/rooms/${roomId}/messages/images`,
        formData,
        {
            headers: {
                ...authHeaders(token),
                "Content-Type": "multipart/form-data",
            },
            params,
        }
    );
};


// =====================================================
// MESSAGE SEARCH
// =====================================================

/**
 * Tìm kiếm tin nhắn trong phòng chat.
 *
 * FE09:
 * Hỗ trợ hủy request tìm kiếm cũ khi từ khóa thay đổi.
 *
 * FE10:
 * Debounce sẽ được triển khai tại tầng hook/component,
 * không thực hiện trực tiếp trong API này.
 */
export const searchRoomMessages = (
    token,
    roomId,
    userId,
    keyword,
    signal
) => {
    return apiClient.get(
        `/api/chat/rooms/${roomId}/messages/search`,
        {
            headers: authHeaders(token),
            params: {
                userId,
                keyword,
            },
            signal,
        }
    );
};
