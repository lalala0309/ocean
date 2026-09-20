import { Client } from "@stomp/stompjs";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.2.23:8080";

const getMapWebSocketUrl = () => {
    const wsBaseUrl =
        API_BASE_URL
            .replace(
                /^http:\/\//,
                "ws://",
            )
            .replace(
                /^https:\/\//,
                "wss://",
            );

    return `${wsBaseUrl}/ws-map-native`;
};

export const createMapClient = (
    token: string,
) => {
    const brokerURL =
        getMapWebSocketUrl();

    console.log(
        "MAP WEBSOCKET URL:",
        brokerURL,
    );

    const client = new Client({
        brokerURL,

        connectHeaders: {
            Authorization:
                `Bearer ${token}`,
        },

        reconnectDelay: 3000,

        connectionTimeout: 10000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        forceBinaryWSFrames: true,

        debug: (message) => {
            console.log(
                "[MAP STOMP]",
                message,
            );
        },

        onWebSocketError: (event) => {
            console.error(
                "[MAP WEBSOCKET ERROR]",
                event,
            );
        },

        onWebSocketClose: (event) => {
            console.log(
                "[MAP WEBSOCKET CLOSED]",
                {
                    code: event.code,
                    reason: event.reason,
                    wasClean:
                        event.wasClean,
                },
            );
        },
    });

    return client;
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
        console.warn(
            "MAP GPS: WebSocket chưa kết nối",
        );

        return false;
    }

    const data = {
        bookingId:
            Number(payload.bookingId),

        latitude:
            Number(payload.latitude),

        longitude:
            Number(payload.longitude),

        accuracy:
            payload.accuracy != null &&
            payload.accuracy >= 0
                ? payload.accuracy
                : null,

        speed:
            payload.speed != null &&
            payload.speed >= 0
                ? payload.speed
                : null,

        heading:
            payload.heading != null &&
            payload.heading >= 0
                ? payload.heading
                : null,

        source:
            payload.source ?? "REAL",
    };

    client.publish({
        destination:
            "/app/tracking/location",

        body:
            JSON.stringify(data),
    });

    console.log(
        "MAP GPS SENT:",
        data,
    );

    return true;
};