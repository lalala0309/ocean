import { Client } from "@stomp/stompjs";
import { API_BASE_URL } from "../api/apiClient";

const getMapWebSocketUrl = () => {
    const base = String(API_BASE_URL ?? "")
        .trim()
        .replace(/\/+$/, "");

    if (!/^https?:\/\//i.test(base)) {
        throw new Error("EXPO_PUBLIC_API_URL không hợp lệ.");
    }

    return base
        .replace(/^http:/i, "ws:")
        .replace(/^https:/i, "wss:") + "/ws-map-native";
};

export const createMapClient = (token: string) => {
    const accessToken = token.trim().replace(/^Bearer\s+/i, "");

    if (!accessToken) {
        throw new Error("Không tìm thấy phiên đăng nhập.");
    }

    return new Client({
        brokerURL: getMapWebSocketUrl(),
        connectHeaders: {
            Authorization: `Bearer ${accessToken}`,
        },
        reconnectDelay: 3000,
        connectionTimeout: 10000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        forceBinaryWSFrames: true,
        onWebSocketError: () => {
            console.warn("MAP: lỗi kết nối WebSocket.");
        },
        onWebSocketClose: (event) => {
            console.log("MAP: WebSocket đã đóng", event.code);
        },
    });
};

export const sendMapGpsLocation = (
    client: Client | null,
    payload: {
        bookingId: number;
        latitude: number;
        longitude: number;
        accuracy?: number | null;
        speed?: number | null;
        heading?: number | null;
        source?: string;
    },
) => {
    if (!client?.connected) {
        console.warn("MAP GPS: WebSocket chưa kết nối");
        return false;
    }

    const data = {
        bookingId: Number(payload.bookingId),
        latitude: Number(payload.latitude),
        longitude: Number(payload.longitude),
        accuracy:
            payload.accuracy != null && payload.accuracy >= 0
                ? payload.accuracy
                : null,
        speed:
            payload.speed != null && payload.speed >= 0
                ? payload.speed
                : null,
        heading:
            payload.heading != null && payload.heading >= 0
                ? payload.heading
                : null,
        source: payload.source ?? "REAL",
    };

    client.publish({
        destination: "/app/tracking/location",
        body: JSON.stringify(data),
    });

    return true;
};
