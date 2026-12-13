import axios from "axios";

import type {
    MobileFile,
} from "./ChatApi";

// ============================================================
// ENVIRONMENT CONFIGURATION
// ============================================================

const AI_BASE_URL = (
    process.env.EXPO_PUBLIC_AI_BASE_URL ?? ""
)
    .trim()
    .replace(/\/+$/, "");

const requireAiBaseUrl = () => {
    if (!/^https?:\/\/[^/\s]+/i.test(AI_BASE_URL)) {
        throw new Error(
            "EXPO_PUBLIC_AI_BASE_URL chưa được cấu hình hoặc không hợp lệ.",
        );
    }

    return AI_BASE_URL;
};

// ============================================================
// TEXT MODERATION
// ============================================================

export const scanModerationText = async (
    text: string,
) => {
    const response = await axios.post(
        `${requireAiBaseUrl()}/ai/moderation/text/scan`,
        {
            text,
        },
    );

    return response.data;
};

// ============================================================
// IMAGE MODERATION
// ============================================================

export const scanModerationImage = async (
    image: MobileFile,
) => {
    const baseUrl =
        requireAiBaseUrl();

    const formData =
        new FormData();

    formData.append(
        "image",
        {
            uri: image.uri,
            name: image.name,
            type: image.type,
        } as any,
    );

    const response = await axios.post(
        `${baseUrl}/ai/moderation/image/scan`,
        formData,
        {
            headers: {
                "Content-Type":
                    "multipart/form-data",
            },
        },
    );

    return response.data;
};