import apiClient from "./apiClient";

const AUTH_BASE = "/api/auth";

export const login = async (payload) => {
    try {
        console.log("LOGIN URL:", `${AUTH_BASE}/login`);
        console.log("LOGIN PAYLOAD:", payload);

        const response = await apiClient.post(`${AUTH_BASE}/login`, payload);

        console.log("LOGIN RESPONSE:", response.data);
        return response.data;
    } catch (error) {
        console.error("LOGIN STATUS:", error.response?.status);
        console.error("LOGIN RESPONSE DATA:", error.response?.data);
        console.error("LOGIN ERROR MESSAGE:", error.message);
        console.error("LOGIN REQUEST URL:", error.config?.baseURL + error.config?.url);
        console.error("LOGIN REQUEST DATA:", error.config?.data);

        throw error;
    }
};

export const loginWithGoogle = async (payload) => {
    const response = await apiClient.post(`${AUTH_BASE}/google`, payload);
    return response.data;
};

export const register = async (payload) => {
    const response = await apiClient.post(`${AUTH_BASE}/register`, payload);
    return response.data;
};
