import axios from "axios";

export function getApiErrorMessage(
    error: unknown,
): string {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data as
            | {
                message?: string;
                error?: string;
            }
            | string
            | undefined;

        if (typeof data === "string") {
            return data;
        }

        if (data?.message) {
            return data.message;
        }

        if (data?.error) {
            return data.error;
        }

        if (error.code === "ECONNABORTED") {
            return [
                "Request bị timeout.",
                `Code: ${error.code}`,
                `Message: ${error.message}`,
                `URL: ${error.config?.baseURL ?? ""}${error.config?.url ?? ""}`,
                `Timeout: ${error.config?.timeout ?? "không xác định"}ms`,
                "Server không trả phản hồi trong thời gian cho phép.",
            ].join("\n");
        }

        if (!error.response) {
            return [
                "Không nhận được phản hồi từ máy chủ.",
                `Code: ${error.code ?? "không có"}`,
                `Message: ${error.message}`,
                `URL: ${error.config?.baseURL ?? ""}${error.config?.url ?? ""}`,
            ].join("\n");
        }

        return [
            `HTTP Status: ${error.response.status}`,
            `Message: ${error.message}`,
            `Data: ${JSON.stringify(error.response.data)}`,
        ].join("\n");
    }

    if (error instanceof Error) {
        return `${error.name}: ${error.message}`;
    }

    return `Lỗi không xác định: ${String(error)}`;
}
