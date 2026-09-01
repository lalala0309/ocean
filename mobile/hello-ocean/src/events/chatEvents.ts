import { DeviceEventEmitter } from "react-native";

export const CHAT_TOAST_EVENT = "ocean-chat-toast";
export const CHAT_ROOM_UPDATE_EVENT = "ocean-chat-room-update";
export const CHAT_READ_EVENT = "ocean-chat-read";
export const CHAT_MODERATION_EVENT = "ocean-chat-moderation";
export const CHAT_PRESENCE_EVENT = "ocean-chat-presence";

export const emitChatToast = (data: any) =>
  DeviceEventEmitter.emit(CHAT_TOAST_EVENT, data);

export const emitChatRoomUpdate = (data: any) =>
  DeviceEventEmitter.emit(CHAT_ROOM_UPDATE_EVENT, data);

export const emitChatRead = (data: any) =>
  DeviceEventEmitter.emit(CHAT_READ_EVENT, data);

export const emitChatModeration = (data: any) =>
  DeviceEventEmitter.emit(CHAT_MODERATION_EVENT, data);

export const emitChatPresence = (data: any) =>
  DeviceEventEmitter.emit(CHAT_PRESENCE_EVENT, data);
