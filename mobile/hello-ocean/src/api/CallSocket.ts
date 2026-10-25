import AsyncStorage from "@react-native-async-storage/async-storage";
import { Client, type IMessage } from "@stomp/stompjs";

import apiClient from "./apiClient";

export type CallSocketEvent = {
    eventType?: string;
    type?: string;
    data?: unknown;
    call?: unknown;
    session?: unknown;
    payload?: unknown;
    [key: string]: unknown;
};

type CallEventListener = (
    event: CallSocketEvent,
) => void;

let client: Client | null = null;

let connectionPromise: Promise<Client> | null = null;

const listeners = new Set<CallEventListener>();

function getSocketUrl(): string {
    const httpBase = String(
        process.env.EXPO_PUBLIC_API_URL ||
        apiClient.defaults.baseURL ||
        "",
    ).replace(/\/$/, "");

    const configured =
        process.env.EXPO_PUBLIC_CALL_SOCKET_URL;

    const base = configured || `${httpBase}/ws-call`;

    if (!base || base === "/ws-call") {
        throw new Error(
            "Thiếu EXPO_PUBLIC_API_URL hoặc EXPO_PUBLIC_CALL_SOCKET_URL.",
        );
    }

    return base
        .replace(/^http:/i, "ws:")
        .replace(/^https:/i, "wss:");
}

async function getAccessToken(): Promise<string> {
    const commonHeaders = apiClient.defaults.headers.common;

    const header = commonHeaders?.Authorization;

    if (
        typeof header === "string" &&
        header.trim()
    ) {
        return header
            .replace(/^Bearer\s+/i, "")
            .trim();
    }

    const values = await AsyncStorage.multiGet([
        "accessToken",
        "token",
        "authToken",
    ]);

    for (const [, raw] of values) {
        if (raw && raw.trim()) {
            return raw
                .replace(/^Bearer\s+/i, "")
                .replace(/^"|"$/g, "")
                .trim();
        }
    }

    throw new Error(
        "Không tìm thấy access token để kết nối Call WebSocket.",
    );
}

function onMessage(message: IMessage): void {
    try {
        const event = JSON.parse(
            message.body,
        ) as CallSocketEvent;

        for (const listener of listeners) {
            listener(event);
        }
    } catch (error) {
        console.warn(
            "[CALL SOCKET] Dữ liệu STOMP không hợp lệ:",
            error,
        );
    }
}

export function subscribeCallEvents(
    listener: CallEventListener,
): () => void {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

export async function connectCallSocket(): Promise<Client> {
    if (client?.connected) {
        return client;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const token = await getAccessToken();
    const brokerURL = getSocketUrl();

    connectionPromise = new Promise<Client>(
        (resolve, reject) => {
            const next = new Client({
                brokerURL,

                connectHeaders: {
                    Authorization: `Bearer ${token}`,
                },

                reconnectDelay: 5000,
                heartbeatIncoming: 10000,
                heartbeatOutgoing: 10000,
                connectionTimeout: 10000,

                onConnect: () => {
                    next.subscribe(
                        "/user/queue/calls",
                        onMessage,
                    );

                    next.subscribe(
                        "/user/queue/call-events",
                        onMessage,
                    );

                    resolve(next);
                },

                onStompError: (frame) => {
                    reject(
                        new Error(
                            frame.headers.message ||
                            frame.body ||
                            "Call STOMP error",
                        ),
                    );
                },

                onWebSocketError: () => {
                    reject(
                        new Error(
                            "Không thể kết nối WebSocket đến Call Service.",
                        ),
                    );
                },
            });

            client = next;
            next.activate();
        },
    ).finally(() => {
        connectionPromise = null;
    });

    return connectionPromise;
}

export async function disconnectCallSocket(): Promise<void> {
    const existing = client;

    client = null;
    connectionPromise = null;

    if (existing) {
        await existing.deactivate();
    }
}

export function isCallSocketConnected(): boolean {
    return Boolean(client?.connected);
}
