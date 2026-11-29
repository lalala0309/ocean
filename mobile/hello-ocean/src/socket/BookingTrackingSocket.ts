import { Client, type StompConfig } from '@stomp/stompjs';

export function createBookingTrackingSocket(
    token: string,
    callbacks: Pick<StompConfig, 'onConnect' | 'onWebSocketClose' | 'onStompError'>,
): Client {
    const base = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();
    if (!base) throw new Error('Thiếu EXPO_PUBLIC_API_URL');
    const brokerURL = base.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:').replace(/\/+$/, '') + '/ws-map-native';
    return new Client({
        brokerURL,
        connectHeaders: { Authorization: `Bearer ${token}` },
        reconnectDelay: 3000,
        connectionTimeout: 10000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        forceBinaryWSFrames: true,
        ...callbacks,
    });
}
