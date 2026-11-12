import axios from "axios";

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!rawApiBaseUrl) {
    throw new Error(
        "Missing required environment variable: VITE_API_BASE_URL"
    );
}

export const API_BASE_URL = String(rawApiBaseUrl)
    .trim()
    .replace(/\/+$/, "");

if (!API_BASE_URL) {
    throw new Error(
        "VITE_API_BASE_URL must not be empty"
    );
}

const apiClient = axios.create({
    baseURL: API_BASE_URL,
});

export const authHeaders = (token) => {
    if (!token) {
        return {};
    }

    return {
        Authorization: `Bearer ${token}`,
    };
};

export const resolveApiUrl = (url) => {
    if (!url) {
        return "";
    }

    const value = String(url).trim();

    if (value.startsWith("http://")) {
        return value;
    }

    if (value.startsWith("https://")) {
        return value;
    }

    if (value.startsWith("blob:")) {
        return value;
    }

    if (value.startsWith("data:")) {
        return value;
    }

    const path = value.startsWith("/")
        ? value
        : `/${value}`;

    return `${API_BASE_URL}${path}`;
};

export const WS_BASE_URL =
    API_BASE_URL.replace(/^http/, "ws");

export default apiClient;
