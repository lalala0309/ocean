import apiClient, {
    authHeaders,
    getAuthHeaders,
} from "./apiClient";
import { getAuthSession } from "../storage/authStorage";

// URL và timeout dùng chung từ apiClient.ts.
const RECOMMENDATION_BASE = "/api/recommendations";
const pendingRequests = new Map<string, Promise<any>>();

function validId(value: unknown): boolean {
    return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function validatePage(page: number, size: number) {
    if (!Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(size) || size <= 0) {
        throw new Error("Thông số phân trang đề xuất không hợp lệ.");
    }
}

// Dùng chung request đang chạy, phân biệt theo phiên đăng nhập và trang.
async function executeSharedGet(
    endpoint: string,
    page: number,
    size: number,
    requireLogin = false,
): Promise<any> {
    validatePage(page, size);
    const session = await getAuthSession();
    const token = session?.accessToken;
    if (requireLogin && !token) {
        throw new Error("Bạn cần đăng nhập để xem đề xuất cá nhân.");
    }

    const key = JSON.stringify([endpoint, token ?? null, page, size]);
    const existing = pendingRequests.get(key);
    if (existing) return existing;

    const request = apiClient.get(endpoint, {
        params: { page, size },
        ...(token ? { headers: authHeaders(token) } : {}),
    }).then(response => response.data).finally(() => {
        if (pendingRequests.get(key) === request) {
            pendingRequests.delete(key);
        }
    });
    pendingRequests.set(key, request);
    return request;
}

export const getSimilarServices = async (
    serviceId: number,
    page = 0,
    size = 6,
) => {
    if (!validId(serviceId)) return [];
    return executeSharedGet(
        `${RECOMMENDATION_BASE}/services/${Number(serviceId)}`,
        page,
        size,
    );
};

export const getPersonalizedRecommendations = async (
    userId: number,
    page = 0,
    size = 6,
) => {
    if (!validId(userId)) {
        return { content: [], page, size, hasNext: false };
    }
    return executeSharedGet(
        `${RECOMMENDATION_BASE}/users/${Number(userId)}`,
        page,
        size,
        true,
    );
};

export const recordServiceView = async (
    userId: number,
    serviceId: number,
) => {
    if (!validId(userId) || !validId(serviceId)) {
        return {
            recorded: false,
            message: "Thiếu userId hoặc serviceId hợp lệ",
        };
    }
    const response = await apiClient.post(
        `${RECOMMENDATION_BASE}/views`,
        {
            userId: Number(userId),
            serviceId: Number(serviceId),
        },
        { headers: await getAuthHeaders() },
    );
    return response.data;
};
