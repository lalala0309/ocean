import {
    API_BASE_URL,
} from "../constants/env";

export const resolveApiUrl = (
    path?: string | null,
): string => {
    if (!path?.trim()) {
        return "";
    }

    const value = path.trim();

    if (
        /^(https?:\/\/|file:|content:|data:|blob:)/i.test(value)
    ) {
        return value;
    }

    const origin = new URL(
        API_BASE_URL,
    ).origin;

    return `${origin}/${value.replace(/^\/+/, "")}`;
};