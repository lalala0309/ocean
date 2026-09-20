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

/**
 * Gọi OSRM public để lấy tuyến đường thật.
 *
 * OSRM dùng:
 * longitude,latitude
 *
 * Mobile sẽ lưu polyline:
 * latitude,longitude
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
        "https://router.project-osrm.org/route/v1/driving/" +
        `${fromLongitude},${fromLatitude};${toLongitude},${toLatitude}` +
        "?overview=full&geometries=geojson";

    console.log(
        "OSRM REQUEST:",
        {
            fromLatitude,
            fromLongitude,
            toLatitude,
            toLongitude,
        },
    );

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

    const polyline: [
        number,
        number,
    ][] =
        route.geometry.coordinates.map(
            (
                coordinate: [
                    number,
                    number,
                ],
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

    const result = {
        polyline,

        distanceMeters:
            Number(route.distance),

        durationSeconds:
            Number(route.duration),
    };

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

    return result;
}