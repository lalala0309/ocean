import {
    getAllProvinces,
    getCommunesByProvince,
} from "./AreaApi";

// =========================================================
// AREA SEARCH CACHE
// =========================================================

const CACHE_TTL_MS =
    5 * 60 * 1000;

const MAX_CACHE_ENTRIES = 100;

const areaCache = new Map();

// =========================================================
// LOAD DATA WITH CACHE
// =========================================================

const loadCachedArea = async (
    key,
    loader
) => {
    const now = Date.now();

    const cached =
        areaCache.get(key);

    if (cached?.promise) {
        return cached.promise;
    }

    if (
        cached &&
        cached.expiresAt > now
    ) {
        return cached.data;
    }

    // Dọn các cache đã hết hạn.

    for (
        const [cacheKey, entry]
        of areaCache
    ) {
        if (
            !entry.promise &&
            entry.expiresAt <= now
        ) {
            areaCache.delete(cacheKey);
        }
    }

    // Giới hạn bộ nhớ, không xóa request
    // vẫn đang được xử lý.

    while (
        areaCache.size >= MAX_CACHE_ENTRIES
    ) {
        const removableKey =
            Array.from(areaCache.entries())
                .find(([, entry]) =>
                    !entry.promise
                )?.[0];

        if (removableKey == null) {
            return loader();
        }

        areaCache.delete(removableKey);
    }

    const entry = {
        data: null,

        expiresAt: 0,

        promise: null,
    };

    areaCache.set(
        key,
        entry
    );

    entry.promise = Promise.resolve()

        .then(loader)

        .then((data) => {
            entry.data = data;

            entry.expiresAt =
                Date.now() + CACHE_TTL_MS;

            entry.promise = null;

            return data;
        })

        .catch((error) => {
            if (
                areaCache.get(key) === entry
            ) {
                areaCache.delete(key);
            }

            throw error;
        });

    return entry.promise;
};

// =========================================================
// CACHE DANH SÁCH TỈNH / THÀNH PHỐ
// =========================================================

export const getCachedProvinces = async () => {
    return loadCachedArea(
        "provinces",

        () => getAllProvinces()
    );
};

// =========================================================
// CACHE DANH SÁCH XÃ / PHƯỜNG
// =========================================================

export const getCachedCommunesByProvince = async (
    provinceCode
) => {
    if (
        provinceCode == null ||
        String(provinceCode).trim() === ""
    ) {
        return [];
    }

    const code =
        String(provinceCode).trim();

    return loadCachedArea(
        `communes:${code}`,

        () => getCommunesByProvince(code)
    );
};

// =========================================================
// CLEAR CACHE
// =========================================================

export const clearAreaSearchCache = () => {
    areaCache.clear();
};