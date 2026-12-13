import apiClient, { getAuthHeaders } from "./apiClient";

// ======================================================
// TYPES
// ======================================================

export type ChatRoomType =
    | "STORE_CUSTOMER"
    | "OWNER_STAFF"
    | "BOOKING_STAFF_CUSTOMER"
    | "INTERNAL_STORE";

export type ChatMessageType = "TEXT" | "IMAGE";
export type ChatModerationStatus = "CLEAN" | "FLAGGED" | "BLOCKED" | string;

export type ChatAttachment = {
    attachmentId?: number;
    fileName?: string;
    fileUrl: string;
    fileType?: string;
};

export type ChatMessage = {
    messageId: number;
    roomId?: number;
    senderId: number;
    senderName?: string;
    senderAvatar?: string | null;
    messageType: ChatMessageType | string;
    content?: string | null;
    createdAt: string;
    isDeleted?: boolean;
    deleted?: boolean;
    attachments?: ChatAttachment[];
    moderationStatus?: ChatModerationStatus;
    replyToMessageId?: number | null;
    replyToSenderName?: string | null;
    replyToContent?: string | null;
    replyToType?: string | null;
    replyToRevoked?: boolean;
};

export type ChatRoom = {
    roomId: number;
    roomType: ChatRoomType | string;
    roomName?: string | null;
    providerId?: number | null;
    providerName?: string | null;
    targetUserId?: number | null;
    targetDisplayName?: string | null;
    targetAvatarUrl?: string | null;
    avatarUrl?: string | null;
    lastMessage?: string | null;
    lastMessageAt?: string | null;
    lastSenderId?: number | null;
    unreadCount?: number;
};

export type ChatMessagePage = {
    messages: ChatMessage[];
    hasMore: boolean;
    nextBeforeMessageId?: number | null;
};

export type CreateInternalStoreRoomPayload = {
    providerId: number;
};

export type CreateStoreCustomerRoomPayload = {
    providerId: number;
    customerId: number;
};

export type CreateOwnerStaffRoomPayload = {
    providerId: number;
    ownerId?: number;
    staffId?: number;
};

export type CreateBookingStaffCustomerRoomPayload = {
    bookingId: number;
};

export type SendChatMessagePayload = {
    senderId: number;
    messageType: ChatMessageType | string;
    content?: string;
    replyToMessageId?: number | null;
};

export type MobileFile = {
    uri: string;
    name: string;
    type: string;
};

export type MobileChatImage = {
    uri: string;
    name?: string;
    type?: string;
};

// ======================================================
// CHAT ROOMS
// ======================================================

export const createInternalStoreRoom = async (
    data: CreateInternalStoreRoomPayload,
) => apiClient.post(
    "/api/chat/rooms/internal-store",
    data,
    { headers: await getAuthHeaders() },
);

export const createStoreCustomerRoom = async (
    data: CreateStoreCustomerRoomPayload,
) => apiClient.post(
    "/api/chat/rooms/store-customer",
    data,
    { headers: await getAuthHeaders() },
);

export const createOwnerStaffRoom = async (
    data: CreateOwnerStaffRoomPayload,
) => apiClient.post(
    "/api/chat/rooms/owner-staff",
    data,
    { headers: await getAuthHeaders() },
);

export const createBookingStaffCustomerRoom = async (
    data: CreateBookingStaffCustomerRoomPayload,
) => apiClient.post(
    "/api/chat/rooms/booking-staff-customer",
    data,
    { headers: await getAuthHeaders() },
);

export const getMyChatRooms = async (
    userId: number,
    signal?: AbortSignal,
) =>
    apiClient.get<ChatRoom[]>(
        "/api/chat/rooms/my",
        {
            params: { userId },
            headers: await getAuthHeaders(),
            signal,
        },
    );

// ======================================================
// MESSAGES
// ======================================================

export const sendChatMessage = async (
    roomId: number,
    data: SendChatMessagePayload,
) => apiClient.post<ChatMessage>(
    `/api/chat/rooms/${roomId}/messages`,
    data,
    { headers: await getAuthHeaders() },
);

export const getRoomMessages = async (
    roomId: number,
    userId: number,
) => apiClient.get<ChatMessage[]>(
    `/api/chat/rooms/${roomId}/messages`,
    {
        params: { userId },
        headers: await getAuthHeaders(),
    },
);

export const markRoomAsRead = async (
    roomId: number,
    userId: number,
) => apiClient.post(
    `/api/chat/rooms/${roomId}/read`,
    { userId },
    { headers: await getAuthHeaders() },
);

export const revokeMessage = async (
    messageId: number,
    userId: number,
) => apiClient.put<ChatMessage>(
    `/api/chat/messages/${messageId}/revoke`,
    null,
    {
        params: { userId },
        headers: await getAuthHeaders(),
    },
);

export const deleteMessage = async (
    messageId: number,
    userId: number,
) => apiClient.delete(
    `/api/chat/messages/${messageId}`,
    {
        params: { userId },
        headers: await getAuthHeaders(),
    },
);

// ======================================================
// IMAGE MESSAGE
// ======================================================

export const uploadChatImages = async (
    roomId: number,
    senderId: number,
    files: MobileChatImage[],
    replyToMessageId: number | null = null,
) => {
    const headers = await getAuthHeaders();
    const formData = new FormData();

    files.forEach((file, index) => {
        formData.append(
            "files",
            {
                uri: file.uri,
                name: file.name ?? `chat-image-${index}.jpg`,
                type: file.type ?? "image/jpeg",
            } as any,
        );
    });

    const params: {
        senderId: number;
        replyToMessageId?: number;
    } = { senderId };

    if (replyToMessageId !== null) {
        params.replyToMessageId = replyToMessageId;
    }

    return apiClient.post<ChatMessage>(
        `/api/chat/rooms/${roomId}/messages/images`,
        formData,
        {
            params,
            headers: {
                ...headers,
                "Content-Type": "multipart/form-data",
            },
        },
    );
};

// ======================================================
// SEARCH MESSAGE
// ======================================================

export const searchRoomMessages = async (
    roomId: number,
    userId: number,
    keyword: string,
    signal?: AbortSignal,
) => apiClient.get<ChatMessage[]>(
    `/api/chat/rooms/${roomId}/messages/search`,
    {
        params: { userId, keyword },
        headers: await getAuthHeaders(),
        signal,
    },
);

// ======================================================
// MESSAGE PAGINATION (EXISTING)
// ======================================================

export const getRoomMessagesPage = async (
    roomId: number,
    userId: number,
    beforeMessageId: number | null = null,
    size = 15,
    signal?: AbortSignal,
) => {
    const params: {
        userId: number;
        size: number;
        beforeMessageId?: number;
    } = { userId, size };

    if (beforeMessageId !== null) {
        params.beforeMessageId = beforeMessageId;
    }

    return apiClient.get<ChatMessagePage>(
        `/api/chat/rooms/${roomId}/messages/page`,
        {
            params,
            headers: await getAuthHeaders(),
            signal,
        },
    );
};
