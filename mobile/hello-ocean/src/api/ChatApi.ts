import apiClient from "./apiClient";

// ======================================================
// TYPES
// ======================================================

export type ChatRoomType =
    | "STORE_CUSTOMER"
    | "OWNER_STAFF"
    | "BOOKING_STAFF_CUSTOMER"
    | "INTERNAL_STORE";

export type ChatMessageType =
    | "TEXT"
    | "IMAGE";

export type ChatModerationStatus =
    | "CLEAN"
    | "FLAGGED"
    | "BLOCKED"
    | string;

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

export type MobileChatImage = {
    uri: string;
    name?: string;
    type?: string;
};

// ======================================================
// CHAT ROOMS
// ======================================================

export async function createInternalStoreRoom(
    payload: CreateInternalStoreRoomPayload,
) {
    const response = await apiClient.post(
        "/api/chat/rooms/internal-store",
        payload,
    );

    return response.data;
}

export async function createStoreCustomerRoom(
    payload: CreateStoreCustomerRoomPayload,
) {
    const response = await apiClient.post(
        "/api/chat/rooms/store-customer",
        payload,
    );

    return response.data;
}

export async function createOwnerStaffRoom(
    payload: CreateOwnerStaffRoomPayload,
) {
    const response = await apiClient.post(
        "/api/chat/rooms/owner-staff",
        payload,
    );

    return response.data;
}

export async function createBookingStaffCustomerRoom(
    payload: CreateBookingStaffCustomerRoomPayload,
) {
    const response = await apiClient.post(
        "/api/chat/rooms/booking-staff-customer",
        payload,
    );

    return response.data;
}

export async function getMyChatRooms(
    userId: number,
): Promise<ChatRoom[]> {
    const response =
        await apiClient.get<ChatRoom[]>(
            "/api/chat/rooms/my",
            {
                params: {
                    userId,
                },
            },
        );

    return response.data;
}

// ======================================================
// MESSAGES
// ======================================================

export async function sendChatMessage(
    roomId: number,
    payload: SendChatMessagePayload,
): Promise<ChatMessage> {
    const response =
        await apiClient.post<ChatMessage>(
            `/api/chat/rooms/${roomId}/messages`,
            payload,
        );

    return response.data;
}

export async function getRoomMessages(
    roomId: number,
    userId: number,
): Promise<ChatMessage[]> {
    const response =
        await apiClient.get<ChatMessage[]>(
            `/api/chat/rooms/${roomId}/messages`,
            {
                params: {
                    userId,
                },
            },
        );

    return response.data;
}

export async function markRoomAsRead(
    roomId: number,
    userId: number,
) {
    const response =
        await apiClient.post(
            `/api/chat/rooms/${roomId}/read`,
            {
                userId,
            },
        );

    return response.data;
}

export async function revokeMessage(
    messageId: number,
    userId: number,
): Promise<ChatMessage> {
    const response =
        await apiClient.put<ChatMessage>(
            `/api/chat/messages/${messageId}/revoke`,
            null,
            {
                params: {
                    userId,
                },
            },
        );

    return response.data;
}

export async function deleteMessage(
    messageId: number,
    userId: number,
) {
    const response =
        await apiClient.delete(
            `/api/chat/messages/${messageId}`,
            {
                params: {
                    userId,
                },
            },
        );

    return response.data;
}

// ======================================================
// IMAGE MESSAGE
// ======================================================

export async function uploadChatImages(
    roomId: number,
    senderId: number,
    images: MobileChatImage[],
    replyToMessageId?: number | null,
): Promise<ChatMessage> {
    const formData = new FormData();

    images.forEach((image, index) => {
        formData.append(
            "files",
            {
                uri: image.uri,
                name:
                    image.name ??
                    `chat-image-${index}.jpg`,
                type:
                    image.type ??
                    "image/jpeg",
            } as any,
        );
    });

    const response =
        await apiClient.post<ChatMessage>(
            `/api/chat/rooms/${roomId}/messages/images`,
            formData,
            {
                params: {
                    senderId,
                    ...(replyToMessageId
                        ? {
                              replyToMessageId,
                          }
                        : {}),
                },

                headers: {
                    "Content-Type":
                        "multipart/form-data",
                },
            },
        );

    return response.data;
}

// ======================================================
// SEARCH MESSAGE
// ======================================================

export async function searchRoomMessages(
    roomId: number,
    userId: number,
    keyword: string,
): Promise<ChatMessage[]> {
    const response =
        await apiClient.get<ChatMessage[]>(
            `/api/chat/rooms/${roomId}/messages/search`,
            {
                params: {
                    userId,
                    keyword,
                },
            },
        );

    return response.data;
}

// ======================================================
// MESSAGE PAGINATION
// ======================================================

export async function getRoomMessagesPage(
    roomId: number,
    userId: number,
    beforeMessageId: number | null = null,
    size = 20,
): Promise<ChatMessagePage> {
    const response =
        await apiClient.get<ChatMessagePage>(
            `/api/chat/rooms/${roomId}/messages/page`,
            {
                params: {
                    userId,
                    size,

                    ...(beforeMessageId
                        ? {
                              beforeMessageId,
                          }
                        : {}),
                },
            },
        );

    return response.data;
}