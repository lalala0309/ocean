import apiClient from "./apiClient";

export type CallType = "AUDIO" | "VIDEO";

export type CallStatus =
    | "RINGING"
    | "ACCEPTED"
    | "REJECTED"
    | "MISSED"
    | "CANCELLED"
    | "ENDED";

export type CallSession = {
    callSessionId: number;
    bookingId: number;
    callerId?: number;
    receiverId?: number;
    callType?: CallType;
    status?: CallStatus | string;
    createdAt?: string;
    startedAt?: string;
    acceptedAt?: string | null;
    ringExpiresAt?: string | null;
    endedAt?: string | null;
    durationSeconds?: number;
};

const CALL_API_BASE = "/api/calls";

// Có thể cấu hình lại khi đối chiếu với CallController thực tế.
const CREATE_PATH =
    process.env.EXPO_PUBLIC_CALL_CREATE_PATH ||
    `${CALL_API_BASE}/sessions`;

const HISTORY_PATH_TEMPLATE =
    process.env.EXPO_PUBLIC_CALL_HISTORY_PATH ||
    `${CALL_API_BASE}/booking/{bookingId}/history`;

const getSessionPath = (
    callSessionId: number,
    action: string,
) => {
    return `${CALL_API_BASE}/${encodeURIComponent(
        String(callSessionId),
    )}/${action}`;
};

export async function createCallSession(
    bookingId: number,
    callType: CallType = "AUDIO",
): Promise<CallSession> {
    if (!Number.isFinite(bookingId) || bookingId <= 0) {
        throw new Error("bookingId không hợp lệ.");
    }

    const response = await apiClient.post<CallSession>(
        CREATE_PATH,
        {
            bookingId,
            callType,
        },
    );

    return response.data;
}

export async function getBookingCallHistory(
    bookingId: number,
): Promise<CallSession[]> {
    const path = HISTORY_PATH_TEMPLATE.replace(
        "{bookingId}",
        encodeURIComponent(String(bookingId)),
    );

    const response = await apiClient.get<
        | CallSession[]
        | {
            content?: CallSession[];
            data?: CallSession[];
            items?: CallSession[];
        }
    >(path);

    const body = response.data;

    if (Array.isArray(body)) {
        return body;
    }

    if (Array.isArray(body?.content)) {
        return body.content;
    }

    if (Array.isArray(body?.data)) {
        return body.data;
    }

    if (Array.isArray(body?.items)) {
        return body.items;
    }

    throw new Error(
        "Call Service trả về lịch sử cuộc gọi không hợp lệ.",
    );
}

export async function acceptCallSession(
    callSessionId: number,
): Promise<CallSession> {
    const response = await apiClient.post<CallSession>(
        getSessionPath(callSessionId, "accept"),
    );

    return response.data;
}

export async function rejectCallSession(
    callSessionId: number,
): Promise<CallSession> {
    const response = await apiClient.post<CallSession>(
        getSessionPath(callSessionId, "reject"),
    );

    return response.data;
}

export async function cancelCallSession(
    callSessionId: number,
): Promise<CallSession> {
    const response = await apiClient.post<CallSession>(
        getSessionPath(callSessionId, "cancel"),
    );

    return response.data;
}

export async function endCallSession(
    callSessionId: number,
): Promise<CallSession> {
    const response = await apiClient.post<CallSession>(
        getSessionPath(callSessionId, "end"),
    );

    return response.data;
}
