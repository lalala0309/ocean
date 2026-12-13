// ============================================================
// ENVIRONMENT CONFIGURATION
// ============================================================

const OSRM_BASE_URL = (
    process.env.EXPO_PUBLIC_OSRM_BASE_URL ?? ""
)
    .trim()
    .replace(/\/+$/, "");

const ENABLE_API_LOG =
    process.env.EXPO_PUBLIC_ENABLE_API_LOG === "true";

const requireOsrmBaseUrl = () => {
    if (!/^https?:\/\/[^/\s]+/i.test(OSRM_BASE_URL)) {
        throw new Error(
            "EXPO_PUBLIC_OSRM_BASE_URL chưa được cấu hình hoặc không hợp lệ.",
        );
    }

    return OSRM_BASE_URL;
};

// ============================================================
// TYPES
// ============================================================

export type OsrmRouteRequest = {
    fromLatitude: number;
    fromLongitude: number;
    toLatitude: number;
    toLongitude: number;
};

export type OsrmRouteResult = {
    polyline: [number, number][];
    distanceMeters: number;
    durationSeconds: number;
};

// ============================================================
// GET ROUTE FROM OSRM
// ============================================================

/**
 * Lấy tuyến đường từ máy chủ OSRM.
 *
 * OSRM sử dụng tọa độ:
 * longitude, latitude
 *
 * Mobile lưu polyline:
 * latitude, longitude
 *
 * Giữ cùng logic với Web.
 */

export async function getRouteFromOSRM({
    fromLatitude,
    fromLongitude,
    toLatitude,
    toLongitude,
}: OsrmRouteRequest): Promise<OsrmRouteResult> {

    const url =
        `${requireOsrmBaseUrl()}/route/v1/driving/` +
        `${fromLongitude},${fromLatitude};` +
        `${toLongitude},${toLatitude}` +
        "?overview=full&geometries=geojson";

    if (ENABLE_API_LOG) {
        console.log(
            "OSRM REQUEST: Đang tải tuyến đường",
        );
    }

    const response =
        await fetch(url);

    if (!response.ok) {
        throw new Error(
            "Không gọi được OSRM",
        );
    }

    const data =
        await response.json();

    const route =
        data.routes?.[0];

    if (!route) {
        throw new Error(
            "Không tìm thấy tuyến đường",
        );
    }

    const polyline: [number, number][] =
        route.geometry.coordinates.map(
            (
                coordinate: [number, number],
            ) => {
                const [
                    longitude,
                    latitude,
                ] = coordinate;

                return [
                    latitude,
                    longitude,
                ];
            },
        );

    const result: OsrmRouteResult = {
        polyline,

        distanceMeters:
            Number(route.distance),

        durationSeconds:
            Number(route.duration),
    };

    if (ENABLE_API_LOG) {
        console.log(
            "OSRM RESPONSE:",
            {
                distanceMeters:
                    result.distanceMeters,

                durationSeconds:
                    result.durationSeconds,

                polylinePoints:
                    result.polyline.length,
            },
        );
    }

    return result;
}