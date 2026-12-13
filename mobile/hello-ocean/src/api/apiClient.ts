import axios from "axios";

import { getAuthSession } from "../storage/authStorage";

// =====================================================
// ENVIRONMENT CONFIGURATION
// =====================================================

const API_BASE_URL = (
    process.env.EXPO_PUBLIC_API_URL ?? ""
)
    .trim()
    .replace(/\/+$/, "");

const timeoutValue = Number(
    process.env.EXPO_PUBLIC_API_TIMEOUT ?? "60000",
);

const API_TIMEOUT =
    Number.isFinite(timeoutValue) &&
    timeoutValue > 0
        ? timeoutValue
        : 60000;

const ENABLE_API_LOG =
    process.env.EXPO_PUBLIC_ENABLE_API_LOG === "true";

// =====================================================
// VALIDATE CONFIGURATION
// =====================================================

if (!/^https?:\/\/[^/\s]+/i.test(API_BASE_URL)) {
    throw new Error(
        "EXPO_PUBLIC_API_URL chưa được cấu hình hoặc không hợp lệ.",
    );
}

// =====================================================
// AXIOS CLIENT
// =====================================================

const apiClient = axios.create({
    baseURL: API_BASE_URL,

    timeout: API_TIMEOUT,

    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

// =====================================================
// API CONFIGURATION LOG
// =====================================================

if (ENABLE_API_LOG) {
    console.log(
        "API BASE URL:",
        API_BASE_URL,
    );

    console.log(
        "API TIMEOUT:",
        API_TIMEOUT,
    );
}

// =====================================================
// REQUEST INTERCEPTOR
// =====================================================

apiClient.interceptors.request.use(
    (config) => {
        if (ENABLE_API_LOG) {
            console.log(
                "========== API REQUEST ==========",
            );

            console.log(
                "METHOD:",
                config.method?.toUpperCase(),
            );

            console.log(
                "URL:",
                String(config.url ?? "").split("?")[0],
            );
        }

        return config;
    },

    (error) => {
        if (ENABLE_API_LOG) {
            console.error(
                "REQUEST INTERCEPTOR ERROR:",
                error.code ?? error.name,
            );
        }

        return Promise.reject(error);
    },
);

// =====================================================
// RESPONSE INTERCEPTOR
// =====================================================

apiClient.interceptors.response.use(
    (response) => {
        if (ENABLE_API_LOG) {
            console.log(
                "========== API RESPONSE ==========",
            );

            console.log(
                "STATUS:",
                response.status,
            );
        }

        return response;
    },

    (error) => {
        if (ENABLE_API_LOG) {
            console.error(
                "========== API ERROR ==========",
            );

            console.error(
                "NAME:",
                error.name,
            );

            console.error(
                "CODE:",
                error.code,
            );

            console.error(
                "STATUS:",
                error.response?.status,
            );

            console.error(
                "REQUEST URL:",
                String(
                    error.config?.url ?? "",
                ).split("?")[0],
            );

            console.error(
                "REQUEST METHOD:",
                error.config?.method,
            );
        }

        return Promise.reject(error);
    },
);

// =====================================================
// AUTH HEADERS
// =====================================================

export const authHeaders = (
    token: string,
) => ({
    Authorization: `Bearer ${token}`,
});

// =====================================================
// EXPORT API BASE URL
// =====================================================

export { API_BASE_URL };

// =====================================================
// GET AUTH TOKEN
// =====================================================

export const requireAuthToken =
    async (): Promise<string> => {
        const session =
            await getAuthSession();

        const token =
            session?.accessToken;

        if (!token) {
            throw new Error(
                "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
            );
        }

        return token;
    };

// =====================================================
// GET AUTH HEADERS
// =====================================================

export const getAuthHeaders = async () => {
    const token =
        await requireAuthToken();

    return authHeaders(token);
};

// =====================================================
// EXPORT DEFAULT
// =====================================================

export default apiClient;