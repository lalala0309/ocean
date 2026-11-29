import {
    getMySearchHistory,
    getRecentMapServiceHistory,
    getRecentMapAddressHistory,
} from "./SearchApi";

// =========================================================
// SEARCH HISTORY CACHE
// =========================================================

const CACHE_TTL_MS = 30 * 1000;

const MAX_CACHE_ENTRIES = 30;

const historyCache = new Map();

let currentSessionToken = null;

// =========================================================
// SESSION MANAGEMENT
// =========================================================

const getSessionToken = () => {
    const token =
        localStorage.getItem("token") || null;

    if (currentSessionToken !== token) {
        historyCache.clear();

        currentSessionToken = token;
    }

    return token;
};

// =========================================================
// LOAD HISTORY WITH SHARED PROMISE
// =========================================================

const loadCachedHistory = async (
    key,
    loader,
    emptyValue
) => {
    const token = getSessionToken();

    if (!token) {
        return emptyValue;
    }

    const cached =
        historyCache.get(key);

    if (cached?.promise) {
        return cached.promise;
    }

    if (
        cached &&
        cached.expiresAt > Date.now()
    ) {
        return cached.data;
    }

    // Xóa cache hết hạn.

    for (const [cacheKey, entry] of historyCache) {
        if (
            !entry.promise &&
            entry.expiresAt <= Date.now()
        ) {
            historyCache.delete(cacheKey);
        }
    }

    // Giới hạn dung lượng cache.

    while (
        historyCache.size >= MAX_CACHE_ENTRIES
    ) {
        const removableKey =
            Array.from(historyCache.entries())
                .find(([, entry]) => !entry.promise)?.[0];

        if (removableKey == null) {
            break;
        }

        historyCache.delete(removableKey);
    }

    const entry = {
        data: null,
        promise: null,
        expiresAt: 0,
    };

    historyCache.set(key, entry);

    entry.promise = Promise.resolve()

        .then(() => {
            if (getSessionToken() !== token) {
                return emptyValue;
            }

            return loader();
        })

        .then((data) => {
            // Không sử dụng dữ liệu tài khoản cũ.

            if (getSessionToken() !== token) {
                return emptyValue;
            }

            // Cache đã bị vô hiệu hóa trong lúc tải.
            // Lấy dữ liệu mới thay vì trả kết quả cũ.

            if (historyCache.get(key) !== entry) {
                return loadCachedHistory(
                    key,
                    loader,
                    emptyValue
                );
            }

            entry.data = data;

            entry.expiresAt =
                Date.now() + CACHE_TTL_MS;

            entry.promise = null;

            return data;
        })

        .catch((error) => {
            if (historyCache.get(key) === entry) {
                historyCache.delete(key);
            }

            throw error;
        });

    return entry.promise;
};

// =========================================================
// NORMAL SEARCH HISTORY
// =========================================================

export const getCachedSearchHistory = async ({
    page = 0,
    size = 10,
} = {}) => {
    return loadCachedHistory(

        `normal:${page}:${size}`,

        () => getMySearchHistory({
            page,
            size,
        }),

        {
            content: [],
            totalElements: 0,
            totalPages: 0,
            last: true,
        }
    );
};

// =========================================================
// MAP SERVICE HISTORY
// =========================================================

export const getCachedMapServiceHistory = async () => {
    return loadCachedHistory(

        "map:services",

        () => getRecentMapServiceHistory(),

        []
    );
};

// =========================================================
// MAP ADDRESS HISTORY
// =========================================================

export const getCachedMapAddressHistory = async () => {
    return loadCachedHistory(

        "map:addresses",

        () => getRecentMapAddressHistory(),

        []
    );
};

// =========================================================
// INVALIDATE NORMAL SEARCH HISTORY
// =========================================================

export const invalidateSearchHistoryCache = () => {
    getSessionToken();

    for (const key of historyCache.keys()) {
        if (key.startsWith("normal:")) {
            historyCache.delete(key);
        }
    }
};

// =========================================================
// INVALIDATE MAP HISTORY
// =========================================================

export const invalidateMapServiceHistoryCache = () => {
    getSessionToken();

    historyCache.delete("map:services");
};

export const invalidateMapAddressHistoryCache = () => {
    getSessionToken();

    historyCache.delete("map:addresses");
};

// =========================================================
// CLEAR ALL CACHE
// =========================================================

export const clearAllSearchHistoryCache = () => {
    historyCache.clear();

    currentSessionToken = null;
};

// =========================================================
// ACCOUNT CHANGED IN ANOTHER TAB
// =========================================================

window.addEventListener(
    "storage",
    (event) => {
        if (
            event.key === "token" ||
            event.key === "authId" ||
            event.key === null
        ) {
            clearAllSearchHistoryCache();
        }
    }
);

// =========================================================
// SEARCH COMPLETED
// =========================================================

window.addEventListener(
    "search-history-updated",
    invalidateSearchHistoryCache
);