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

    messageType:
    | ChatMessageType
    | string;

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

    roomType:
    | ChatRoomType
    | string;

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
    messageType:
    | ChatMessageType
    | string;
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

export const createInternalStoreRoom = (
    data: CreateInternalStoreRoomPayload,
) =>
    apiClient.post(
        "/api/chat/rooms/internal-store",
        data,
    );

export const createStoreCustomerRoom = (
    data: CreateStoreCustomerRoomPayload,
) =>
    apiClient.post(
        "/api/chat/rooms/store-customer",
        data,
    );

export const createOwnerStaffRoom = (
    data: CreateOwnerStaffRoomPayload,
) =>
    apiClient.post(
        "/api/chat/rooms/owner-staff",
        data,
    );

export const createBookingStaffCustomerRoom = (
    data: CreateBookingStaffCustomerRoomPayload,
) =>
    apiClient.post(
        "/api/chat/rooms/booking-staff-customer",
        data,
    );

export const getMyChatRooms = (
    userId: number,
) =>
    apiClient.get<ChatRoom[]>(
        "/api/chat/rooms/my",
        {
            params: {
                userId,
            },
        },
    );

// ======================================================
// MESSAGES
// ======================================================

export const sendChatMessage = (
    roomId: number,
    data: SendChatMessagePayload,
) =>
    apiClient.post<ChatMessage>(
        `/api/chat/rooms/${roomId}/messages`,
        data,
    );

export const getRoomMessages = (
    roomId: number,
    userId: number,
) =>
    apiClient.get<ChatMessage[]>(
        `/api/chat/rooms/${roomId}/messages`,
        {
            params: {
                userId,
            },
        },
    );

export const markRoomAsRead = (
    roomId: number,
    userId: number,
) =>
    apiClient.post(
        `/api/chat/rooms/${roomId}/read`,
        {
            userId,
        },
    );

export const revokeMessage = (
    messageId: number,
    userId: number,
) =>
    apiClient.put<ChatMessage>(
        `/api/chat/messages/${messageId}/revoke`,
        null,
        {
            params: {
                userId,
            },
        },
    );

export const deleteMessage = (
    messageId: number,
    userId: number,
) =>
    apiClient.delete(
        `/api/chat/messages/${messageId}`,
        {
            params: {
                userId,
            },
        },
    );

// ======================================================
// IMAGE MESSAGE
// ======================================================

export const uploadChatImages = async (
    roomId: number,
    senderId: number,
    files: MobileChatImage[],
    replyToMessageId:
        | number
        | null = null,
) => {
    const formData =
        new FormData();

    files.forEach(
        (
            file,
            index,
        ) => {
            formData.append(
                "files",
                {
                    uri: file.uri,
                    name:
                        file.name ??
                        `chat-image-${index}.jpg`,
                    type:
                        file.type ??
                        "image/jpeg",
                } as any,
            );
        },
    );

    const params: {
        senderId: number;
        replyToMessageId?: number;
    } = {
        senderId,
    };

    if (
        replyToMessageId !==
        null
    ) {
        params.replyToMessageId =
            replyToMessageId;
    }

    return apiClient.post<ChatMessage>(
        `/api/chat/rooms/${roomId}/messages/images`,
        formData,
        {
            params,
            headers: {
                "Content-Type":
                    "multipart/form-data",
            },
        },
    );
};

// ======================================================
// SEARCH MESSAGE
// ======================================================

export const searchRoomMessages = (
    roomId: number,
    userId: number,
    keyword: string,
) =>
    apiClient.get<ChatMessage[]>(
        `/api/chat/rooms/${roomId}/messages/search`,
        {
            params: {
                userId,
                keyword,
            },
        },
    );

// ======================================================
// MESSAGE PAGINATION
// ======================================================

export const getRoomMessagesPage = (
    roomId: number,
    userId: number,
    beforeMessageId:
        | number
        | null = null,
    size = 20,
) => {
    const params: {
        userId: number;
        size: number;
        beforeMessageId?: number;
    } = {
        userId,
        size,
    };

    if (
        beforeMessageId !==
        null
    ) {
        params.beforeMessageId =
            beforeMessageId;
    }

    return apiClient.get<ChatMessagePage>(
        `/api/chat/rooms/${roomId}/messages/page`,
        {
            params,
        },
    );
};
