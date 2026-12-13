import { DeviceEventEmitter } from "react-native";

export const LEAVE_NOTIFICATION_EVENT = "ocean-leave-notification";
export const ORDER_NOTIFICATION_EVENT = "ocean-order-notification";

export const emitLeaveNotification = () =>
    DeviceEventEmitter.emit(LEAVE_NOTIFICATION_EVENT);

export const emitOrderNotification = () =>
    DeviceEventEmitter.emit(ORDER_NOTIFICATION_EVENT);