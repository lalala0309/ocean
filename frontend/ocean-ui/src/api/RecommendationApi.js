import apiClient, {
    authHeaders,
} from "./apiClient";


// =====================================================
// IN-FLIGHT REQUEST MANAGEMENT
// =====================================================

const pendingRequests = new Map();


const buildRequestKey = (
    endpoint,
    token,
    page,
    size
) => {
    return JSON.stringify([
        endpoint,
        token,
        page,
        size,
    ]);
};


const executeSharedGet = (
    endpoint,
    token,
    page,
    size
) => {

    const requestKey = buildRequestKey(
        endpoint,
        token,
        page,
        size
    );

    const existingRequest =
        pendingRequests.get(requestKey);

    if (existingRequest) {
        return existingRequest;
    }

    const request = apiClient.get(
        endpoint,
        {
            params: {
                page,
                size,
            },

            headers: authHeaders(token),
        }
    )
        .then((response) => {
            return response.data;
        })
        .finally(() => {

            if (
                pendingRequests.get(requestKey)
                === request
            ) {
                pendingRequests.delete(
                    requestKey
                );
            }
        });

    pendingRequests.set(
        requestKey,
        request
    );

    return request;
};


// =====================================================
// GET SIMILAR SERVICES
// =====================================================

export const getSimilarServices = async (
    serviceId,
    page = 0,
    size = 6
) => {

    if (!serviceId) {
        return [];
    }

    const token =
        localStorage.getItem("token");

    const endpoint =
        `/api/recommendations/services/${serviceId}`;

    return executeSharedGet(
        endpoint,
        token,
        page,
        size
    );
};


// =====================================================
// GET PERSONALIZED RECOMMENDATIONS
// =====================================================

export const getPersonalizedRecommendations = async (
    userId,
    page = 0,
    size = 6
) => {

    if (!userId) {
        return {
            content: [],
            page,
            size,
            hasNext: false,
        };
    }

    const token =
        localStorage.getItem("token");

    const endpoint =
        `/api/recommendations/users/${userId}`;

    return executeSharedGet(
        endpoint,
        token,
        page,
        size
    );
};


// =====================================================
// RECORD SERVICE VIEW
// =====================================================

/**
 * Ghi nhận hành vi người dùng mở trang chi tiết dịch vụ.
 *
 * Backend chịu trách nhiệm:
 * - Kiểm tra lượt xem trùng lặp.
 * - Lưu lượt xem hợp lệ.
 * - Cập nhật pendingInteractions.
 */

export const recordServiceView = async (
    userId,
    serviceId
) => {

    if (!userId || !serviceId) {

        return {
            recorded: false,
            message: "Thiếu userId hoặc serviceId",
        };
    }

    const token =
        localStorage.getItem("token");

    const response = await apiClient.post(
        "/api/recommendations/views",
        {
            userId: Number(userId),

            serviceId: Number(serviceId),
        },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};