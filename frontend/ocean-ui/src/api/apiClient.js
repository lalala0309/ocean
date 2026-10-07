import axios from "axios";

export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

const apiClient = axios.create({
    baseURL: API_BASE_URL,
});

export const authHeaders = (token) => ({
    Authorization: token ? `Bearer ${token}` : undefined,
});

export default apiClient;
