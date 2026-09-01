import apiClient from "./apiClient";

export type MobileFile = {
  uri: string;
  name: string;
  type: string;
};

export const createInternalStoreRoom = (data: any) =>
  apiClient.post("/api/chat/rooms/internal-store", data);

export const createStoreCustomerRoom = (data: { providerId: number; customerId: number }) =>
  apiClient.post("/api/chat/rooms/store-customer", data);

export const createOwnerStaffRoom = (data: any) =>
  apiClient.post("/api/chat/rooms/owner-staff", data);

export const createBookingStaffCustomerRoom = (data: { bookingId: number }) =>
  apiClient.post("/api/chat/rooms/booking-staff-customer", data);

export const getMyChatRooms = (userId: number) =>
  apiClient.get("/api/chat/rooms/my", { params: { userId } });

export const sendChatMessage = (roomId: number, data: any) =>
  apiClient.post(`/api/chat/rooms/${roomId}/messages`, data);

export const getRoomMessages = (roomId: number, userId: number) =>
  apiClient.get(`/api/chat/rooms/${roomId}/messages`, { params: { userId } });

export const markRoomAsRead = (roomId: number, userId: number) =>
  apiClient.post(`/api/chat/rooms/${roomId}/read`, { userId });

export const revokeMessage = (messageId: number, userId: number) =>
  apiClient.put(`/api/chat/messages/${messageId}/revoke`, null, { params: { userId } });

export const deleteMessage = (messageId: number, userId: number) =>
  apiClient.delete(`/api/chat/messages/${messageId}`, { params: { userId } });

export const uploadChatImages = async (
  roomId: number,
  senderId: number,
  files: MobileFile[],
  replyToMessageId: number | null = null,
) => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as any);
  });

  const params: { senderId: number; replyToMessageId?: number } = { senderId };
  if (replyToMessageId !== null) params.replyToMessageId = replyToMessageId;

  return apiClient.post(`/api/chat/rooms/${roomId}/messages/images`, formData, {
    params,
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const searchRoomMessages = (
  roomId: number,
  userId: number,
  keyword: string,
) => apiClient.get(`/api/chat/rooms/${roomId}/messages/search`, {
  params: { userId, keyword },
});

export const getRoomMessagesPage = (
  roomId: number,
  userId: number,
  beforeMessageId: number | null = null,
  size = 20,
) => {
  const params: { userId: number; size: number; beforeMessageId?: number } = {
    userId,
    size,
  };

  if (beforeMessageId !== null) params.beforeMessageId = beforeMessageId;

  return apiClient.get(`/api/chat/rooms/${roomId}/messages/page`, { params });
};
