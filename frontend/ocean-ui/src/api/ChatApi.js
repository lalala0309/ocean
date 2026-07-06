import apiClient, { authHeaders } from "./apiClient";

// =========================
// Chat Rooms
// =========================

export const createInternalStoreRoom = (token, data) => {
    return apiClient.post("/api/chat/rooms/internal-store", data, {
        headers: authHeaders(token),
    });
};

export const createStoreCustomerRoom = (token, data) => {
    return apiClient.post("/api/chat/rooms/store-customer", data, {
        headers: authHeaders(token),
    });
};

export const createOwnerStaffRoom = (token, data) => {
    return apiClient.post("/api/chat/rooms/owner-staff", data, {
        headers: authHeaders(token),
    });
};

export const createBookingStaffCustomerRoom = (token, data) => {
    return apiClient.post("/api/chat/rooms/booking-staff-customer", data, {
        headers: authHeaders(token),
    });
};

export const getMyChatRooms = (token, userId) => {
    return apiClient.get(`/api/chat/rooms/my?userId=${userId}`, {
        headers: authHeaders(token),
    });
};

// =========================
// Messages
// =========================

export const sendChatMessage = (token, roomId, data) => {
    return apiClient.post(`/api/chat/rooms/${roomId}/messages`, data, {
        headers: authHeaders(token),
    });
};

export const getRoomMessages = (token, roomId, userId) => {
    return apiClient.get(`/api/chat/rooms/${roomId}/messages?userId=${userId}`, {
        headers: authHeaders(token),
    });
};


export const markRoomAsRead = (token, roomId, userId) => {
    return apiClient.post(
        `/api/chat/rooms/${roomId}/read`,
        { userId },
        {
            headers: authHeaders(token),
        }
    );
};

export const revokeMessage = (token, messageId, userId) => {
    return apiClient.put(`/api/chat/messages/${messageId}/revoke?userId=${userId}`, null, {
        headers: authHeaders(token),
    });
};

export const deleteMessage = (token, messageId, userId) => {
    return apiClient.delete(`/api/chat/messages/${messageId}?userId=${userId}`, {
        headers: authHeaders(token),
    });
};


export const uploadChatImages = async (
    token,
    roomId,
    senderId,
    files,
    replyToMessageId = null
) => {
    const formData = new FormData();

    files.forEach((file) => {
        formData.append("files", file);
    });

    const params = { senderId };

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

export const searchRoomMessages = (token, roomId, userId, keyword) => {
    return apiClient.get(`/api/chat/rooms/${roomId}/messages/search`, {
        headers: authHeaders(token),
        params: {
            userId,
            keyword,
        },
    });
};

export const getRoomMessagesPage = (
    token,
    roomId,
    userId,
    beforeMessageId = null,
    size = 20
) => {
    const params = {
        userId,
        size,
    };

    if (beforeMessageId) {
        params.beforeMessageId = beforeMessageId;
    }

    return apiClient.get(`/api/chat/rooms/${roomId}/messages/page`, {
        headers: authHeaders(token),
        params,
    });
};
