import { Client, type StompConfig } from '@stomp/stompjs';
import { API_BASE_URL } from '../api/apiClient';

type TrackingCallbacks = Pick<
    StompConfig,
    'onConnect' | 'onWebSocketClose' | 'onStompError'
>;

export function createBookingTrackingSocket(
    token: string,
    callbacks: TrackingCallbacks,
): Client {
    const base = String(API_BASE_URL ?? '').trim().replace(/\/+$/, '');
    const accessToken = token.trim().replace(/^Bearer\s+/i, '');

    if (!/^https?:\/\//i.test(base)) {
        throw new Error('EXPO_PUBLIC_API_URL không hợp lệ.');
    }

    if (!accessToken) {
        throw new Error('Không tìm thấy phiên đăng nhập.');
    }

    const brokerURL = base
        .replace(/^http:/i, 'ws:')
        .replace(/^https:/i, 'wss:') + '/ws-map-native';

    return new Client({
        brokerURL,
        connectHeaders: {
            Authorization: `Bearer ${accessToken}`,
        },
        reconnectDelay: 3000,
        connectionTimeout: 10000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        forceBinaryWSFrames: true,
        ...callbacks,
    });
}
