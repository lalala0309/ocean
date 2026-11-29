const rawApiUrl =
    process.env.EXPO_PUBLIC_API_URL?.trim();

if (!rawApiUrl) {
    throw new Error(
        "Thiếu biến môi trường EXPO_PUBLIC_API_URL",
    );
}

if (!/^https?:\/\//i.test(rawApiUrl)) {
    throw new Error(
        "EXPO_PUBLIC_API_URL không hợp lệ",
    );
}

const timeout = Number(
    process.env.EXPO_PUBLIC_API_TIMEOUT ?? 60000,
);

export const API_BASE_URL =
    rawApiUrl.replace(/\/+$/, "");

export const CHAT_SOCKET_URL =
    process.env.EXPO_PUBLIC_CHAT_SOCKET_URL?.trim() ?? "";

export const API_TIMEOUT =
    Number.isFinite(timeout) && timeout > 0
        ? timeout
        : 60000;

export const API_DEBUG =
    process.env.EXPO_PUBLIC_API_DEBUG === "true";