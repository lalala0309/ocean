
import apiClient, {
    authHeaders,
} from "./apiClient";


// =====================================================
// CONFIGURATION
// =====================================================

const REQUEST_TIMEOUT = 10_000;

const pendingRequests = new Map();


// =====================================================
// VALIDATE ID
// =====================================================

const isValidId = (value) => {

    const id = Number(value);

    return (
        Number.isSafeInteger(id) &&
        id > 0
    );
};


// =====================================================
// IN-FLIGHT REQUEST MANAGEMENT
// =====================================================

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

            timeout: REQUEST_TIMEOUT,
        }

    )
        .then((response) => {

            return response.data;

        })
        .catch((error) => {

            console.error(
                "[Recommendation API]",
                endpoint,
                error?.response?.status,
                error?.message
            );

            throw error;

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

    if (!isValidId(serviceId)) {

        return [];
    }

    const token =
        localStorage.getItem("token");

    const endpoint =
        `/api/recommendations/services/${Number(serviceId)}`;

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

    if (!isValidId(userId)) {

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
        `/api/recommendations/users/${Number(userId)}`;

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

export const recordServiceView = async (

    userId,

    serviceId

) => {

    if (
        !isValidId(userId) ||
        !isValidId(serviceId)
    ) {

        return {

            recorded: false,

            message: "Thiếu userId hoặc serviceId hợp lệ",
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

            timeout: REQUEST_TIMEOUT,
        }
    );

    return response.data;
};
