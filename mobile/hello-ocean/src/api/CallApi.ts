import apiClient, {
    getAuthHeaders,
} from "./apiClient";

export type CallSession = {
    callSessionId: number;
    bookingId: number;
    callerId: number;
    receiverId: number;

    status: string;

    callType?: "AUDIO" | "VIDEO";

    endedAt?: string | null;
    endedById?: number | null;

    ringExpiresAt?: string | null;
    acceptedAt?: string | null;

    startedAt?: string;
    createdAt?: string;

    durationSeconds?: number | null;
};

/*
 * =====================================================
 * TẠO CUỘC GỌI
 * =====================================================
 */

export async function createCallSession(
    bookingId: number,
    callType: "AUDIO" | "VIDEO" = "AUDIO",
    socketSessionId?: string
): Promise<CallSession> {

    if (!bookingId) {
        throw new Error(
            "Thiếu bookingId."
        );
    }

    if (!socketSessionId) {
        throw new Error(
            "Phiên kết nối cuộc gọi chưa sẵn sàng."
        );
    }

    const headers =
        await getAuthHeaders();

    const { data } =
        await apiClient.post<CallSession>(
            "/api/calls",

            {
                bookingId,
                callType,
                socketSessionId,
            },

            {
                headers,
            }
        );

    return data;
}

/*
 * =====================================================
 * CHI TIẾT CUỘC GỌI
 * =====================================================
 */

export async function getCallSession(
    id: number
): Promise<CallSession> {

    const { data } =
        await apiClient.get<CallSession>(
            `/api/calls/${id}`,

            {
                headers:
                    await getAuthHeaders(),
            }
        );

    return data;
}

/*
 * =====================================================
 * CUỘC GỌI ĐANG HOẠT ĐỘNG
 * =====================================================
 */

export async function getMyActiveCall(
    socketSessionId?: string
): Promise<CallSession | null> {

    if (!socketSessionId) {
        throw new Error(
            "Phiên kết nối cuộc gọi chưa sẵn sàng."
        );
    }

    const headers =
        await getAuthHeaders();

    const { data, status } =
        await apiClient.get<CallSession>(
            "/api/calls/active",

            {
                headers: {

                    ...headers,

                    "X-Call-Socket-Session":
                        socketSessionId,
                },
            }
        );

    if (status === 204) {
        return null;
    }

    return data || null;
}

/*
 * =====================================================
 * LỊCH SỬ CUỘC GỌI
 * =====================================================
 */

export async function getBookingCallHistory(
    id: number
): Promise<CallSession[]> {

    const response =
        await apiClient.get(
            `/api/calls/booking/${id}`,

            {
                headers:
                    await getAuthHeaders(),
            }
        );

    if (!Array.isArray(response.data)) {
        throw new Error(
            "Lịch sử cuộc gọi không hợp lệ."
        );
    }

    return response.data;
}