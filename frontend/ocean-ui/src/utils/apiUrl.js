import apiClient from "../api/apiClient";

export const resolveApiUrl = (url, fallback = "") => {
    if (!url) {
        return fallback;
    }

    const value = String(url).trim();

    // URL đầy đủ thì giữ nguyên
    if (
        value.startsWith("http://") ||
        value.startsWith("https://") ||
        value.startsWith("blob:") ||
        value.startsWith("data:")
    ) {
        return value;
    }

    // Lấy API Gateway đang được cấu hình trong apiClient
    const baseUrl = String(
        apiClient.defaults.baseURL || ""
    ).replace(/\/+$/, "");

    // Ghép Gateway với đường dẫn backend
    return `${baseUrl}/${value.replace(/^\/+/, "")}`;
};
