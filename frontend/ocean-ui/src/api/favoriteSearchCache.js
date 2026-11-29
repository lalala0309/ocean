import {
    getFavoriteServices,
} from "./favoriteApi";

// =========================================================
// FAVORITE CACHE
// =========================================================

const CACHE_TTL_MS = 30 * 1000;

let cacheEntry = null;

const getCurrentToken = () => {
    return localStorage.getItem("token");
};

// =========================================================
// CHUẨN HÓA RESPONSE
// =========================================================

const extractFavoriteIds = (data) => {
    const values = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.content)
                ? data.content
                : [];

    return new Set(
        values
            .map((entry) =>
                entry?.serviceId ??
                entry?.id ??
                entry?.service?.serviceId
            )
            .filter((id) => id != null)
            .map(String)
    );
};

// =========================================================
// LOAD FAVORITE SERVICE IDS
// =========================================================

export const loadFavoriteServiceIds = async () => {
    const token = getCurrentToken();

    if (!token) {
        cacheEntry = null;

        return new Set();
    }

    // Không sử dụng cache của phiên đăng nhập khác.

    if (
        cacheEntry &&
        cacheEntry.token !== token
    ) {
        cacheEntry = null;
    }

    // Request đang chạy:
    // tất cả ServiceCard sử dụng chung Promise.

    if (cacheEntry?.promise) {
        return cacheEntry.promise;
    }

    // Dữ liệu cache vẫn còn hiệu lực.

    if (
        cacheEntry?.data &&
        cacheEntry.expiresAt > Date.now()
    ) {
        return cacheEntry.data;
    }

    const entry = {
        token,
        data: null,
        promise: null,
        expiresAt: 0,
    };

    cacheEntry = entry;

    entry.promise = Promise.resolve()

        .then(() => {
            return getFavoriteServices();
        })

        .then((data) => {
            const favoriteIds =
                extractFavoriteIds(data);

            // Không trả dữ liệu của tài khoản cũ
            // sau khi người dùng đổi tài khoản.

            if (getCurrentToken() !== token) {
                return new Set();
            }

            // Cache có thể đã bị vô hiệu hóa
            // bởi một thao tác cập nhật yêu thích.

            if (cacheEntry !== entry) {
                return loadFavoriteServiceIds();
            }

            entry.data = favoriteIds;

            entry.expiresAt =
                Date.now() + CACHE_TTL_MS;

            entry.promise = null;

            return favoriteIds;
        })

        .catch((error) => {
            if (cacheEntry === entry) {
                cacheEntry = null;
            }

            throw error;
        });

    return entry.promise;
};

// =========================================================
// INVALIDATE CACHE
// =========================================================

export const invalidateFavoriteSearchCache = () => {
    cacheEntry = null;
};

// =========================================================
// INVALIDATE KHI FAVORITE THAY ĐỔI
// =========================================================

window.addEventListener(
    "ocean-favorite-updated",
    invalidateFavoriteSearchCache
);

window.addEventListener(
    "storage",
    (event) => {
        if (
            event.key === "token" ||
            event.key === "authId" ||
            event.key === null
        ) {
            invalidateFavoriteSearchCache();
        }
    }
);