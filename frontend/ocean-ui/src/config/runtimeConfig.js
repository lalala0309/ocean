const runtimeConfig =
    window.__OCEAN_CONFIG__ || {};

const hasRuntimeKey = (key) =>
    Object.prototype.hasOwnProperty.call(
        runtimeConfig,
        key
    );

const getConfigValue = (
    key,
    fallback = ""
) => {
    if (hasRuntimeKey(key)) {
        return String(
            runtimeConfig[key] ?? ""
        ).trim();
    }

    const buildTimeValue =
        import.meta.env[key];

    if (
        buildTimeValue !== undefined
        && buildTimeValue !== null
    ) {
        return String(
            buildTimeValue
        ).trim();
    }

    return fallback;
};

export const API_BASE_URL =
    getConfigValue(
        "VITE_API_BASE_URL"
    ).replace(/\/+$/, "");

export const GOOGLE_CLIENT_ID =
    getConfigValue(
        "VITE_GOOGLE_CLIENT_ID"
    );

export const GOOGLE_REDIRECT_URI =
    getConfigValue(
        "VITE_GOOGLE_REDIRECT_URI",
        `${window.location.origin}/login`
    );

export const OCEANPAY_RECEIVER_BANK =
    getConfigValue(
        "VITE_OCEANPAY_RECEIVER_BANK"
    );

export const OCEANPAY_RECEIVER_ACCOUNT =
    getConfigValue(
        "VITE_OCEANPAY_RECEIVER_ACCOUNT"
    );

export const OCEANPAY_RECEIVER_NAME =
    getConfigValue(
        "VITE_OCEANPAY_RECEIVER_NAME"
    );
