import axios from "axios";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            console.error(
                "API Response Error:",
                error.response.status,
                error.response.data,
            );
        } else if (error.request) {
            console.error(
                "API Network Error:",
                error.message,
            );
        } else {
            console.error(
                "API Error:",
                error.message,
            );
        }

        return Promise.reject(error);
    },
);

export default apiClient;
