import axios from "axios";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.198:8080";

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 60000,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

console.log("API BASE URL:", API_BASE_URL);

apiClient.interceptors.request.use(
    (config) => {
        console.log("========== API REQUEST ==========");
        console.log("METHOD:", config.method?.toUpperCase());
        console.log(
            "URL:",
            `${config.baseURL ?? ""}${config.url ?? ""}`,
        );
        console.log("BODY:", config.data);

        return config;
    },
    (error) => {
        console.error(
            "REQUEST INTERCEPTOR ERROR:",
            error,
        );

        return Promise.reject(error);
    },
);

apiClient.interceptors.response.use(
    (response) => {
        console.log("========== API RESPONSE ==========");
        console.log("STATUS:", response.status);
        console.log("DATA:", response.data);

        return response;
    },
    (error) => {
        console.error("========== API ERROR ==========");
        console.error("NAME:", error.name);
        console.error("MESSAGE:", error.message);
        console.error("CODE:", error.code);
        console.error(
            "STATUS:",
            error.response?.status,
        );
        console.error(
            "RESPONSE DATA:",
            error.response?.data,
        );
        console.error(
            "REQUEST URL:",
            `${error.config?.baseURL ?? ""}${error.config?.url ?? ""}`,
        );
        console.error(
            "REQUEST METHOD:",
            error.config?.method,
        );
        console.error(
            "REQUEST BODY:",
            error.config?.data,
        );

        if (typeof error.toJSON === "function") {
            console.error(
                "FULL AXIOS ERROR:",
                error.toJSON(),
            );
        }

        return Promise.reject(error);
    },
);

// thêm đoạn này
export const authHeaders = (token: string) => ({
    Authorization: `Bearer ${token}`,
});

export default apiClient;
