import apiClient, {
    authHeaders,
} from "./apiClient";

import {
    getCallSocketSessionId,
} from "./CallSocket";

const getToken = () => {
    return localStorage.getItem("token");
};

const requireToken = () => {
    const token = getToken();

    if (!token) {
        throw new Error(
            "Không tìm thấy token đăng nhập"
        );
    }

    return token;
};

/*
 * =====================================================
 * TẠO CUỘC GỌI
 * =====================================================
 */
export const createCallSession = async (
    bookingId,
    callType = "AUDIO"
) => {
    if (!bookingId) {

        throw new Error(
            "Thiếu bookingId"
        );
    }

    const token =
        requireToken();

    const socketSessionId =
        await getCallSocketSessionId();

    const response =
        await apiClient.post(
            "/api/calls",

            {
                bookingId,
                callType,
                socketSessionId,
            },

            {
                headers:
                    authHeaders(token),
            }
        );

    return response.data;
};

/*
 * =====================================================
 * CHI TIẾT CUỘC GỌI
 * =====================================================
 */
export const getCallSession =
    async (callSessionId) => {

        if (!callSessionId) {

            throw new Error(
                "Thiếu callSessionId"
            );
        }

        const response =
            await apiClient.get(
                `/api/calls/${callSessionId}`,

                {
                    headers:
                        authHeaders(
                            requireToken()
                        ),
                }
            );

        return response.data;
    };

/*
 * =====================================================
 * LỊCH SỬ CUỘC GỌI THEO BOOKING
 * =====================================================
 */
export const getBookingCallHistory =
    async (bookingId) => {

        if (!bookingId) {

            throw new Error(
                "Thiếu bookingId"
            );
        }

        const response =
            await apiClient.get(
                `/api/calls/booking/${bookingId}`,

                {
                    headers:
                        authHeaders(
                            requireToken()
                        ),
                }
            );

        return Array.isArray(
            response.data
        )
            ? response.data
            : [];
    };

/*
 * =====================================================
 * CUỘC GỌI ĐANG HOẠT ĐỘNG
 * =====================================================
 *
 * Chỉ lấy cuộc gọi thuộc thiết bị hiện tại.
 *
 * HTTP 204:
 * Không có cuộc gọi đang hoạt động.
 */
export const getMyActiveCall =
    async () => {

        const token =
            getToken();

        if (!token) {
            return null;
        }

        const socketSessionId =
            await getCallSocketSessionId();

        const response =
            await apiClient.get(
                "/api/calls/active",

                {
                    headers: {

                        ...authHeaders(token),

                        "X-Call-Socket-Session":
                            socketSessionId,
                    },
                }
            );

        return response.data || null;
    };