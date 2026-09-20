const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

export type AddressSuggestion = {
    placeId: string;
    description?: string | null;
    mainText?: string | null;
    secondaryText?: string | null;
    commune?: string | null;
    province?: string | null;
    distanceMeters?: number | null;
};

export type GeocodingLocation = {
    placeId?: string | null;
    name?: string | null;
    address?: string | null;
    formattedAddress?: string | null;
    latitude: number;
    longitude: number;
    commune?: string | null;
    province?: string | null;
    deprecatedAddress?: string | null;
    deprecatedCommune?: string | null;
    deprecatedDistrict?: string | null;
    deprecatedProvince?: string | null;
};

type AccessToken =
    string |
    null |
    undefined;

const buildUrl = (
    path: string,
    params: Record<
        string,
        string | number | null | undefined
    >,
) => {
    const query =
        Object.entries(params)
            .filter(
                ([, value]) =>
                    value !== null &&
                    value !== undefined &&
                    value !== "",
            )
            .map(
                ([key, value]) =>
                    `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
            )
            .join("&");

    return `${API_URL}${path}${query ? `?${query}` : ""}`;
};

const getJson = async <T>(
    path: string,
    params: Record<
        string,
        string | number | null | undefined
    >,
    accessToken?: AccessToken,
    signal?: AbortSignal,
): Promise<T> => {
    const headers: Record<
        string,
        string
    > = {
        Accept:
            "application/json",
    };

    // Đồng bộ với web: nếu Map Service đang được common-security bảo vệ,
    // mobile vẫn gửi JWT như apiClient trên web.
    if (accessToken) {
        headers.Authorization =
            `Bearer ${accessToken}`;
    }

    const response =
        await fetch(
            buildUrl(
                path,
                params,
            ),
            {
                method:
                    "GET",
                headers,
                signal,
            },
        );

    if (!response.ok) {
        let message =
            `HTTP ${response.status}`;

        try {
            const body =
                await response.json();

            message =
                body?.message ||
                body?.error ||
                message;
        } catch {
            // Backend không trả JSON thì giữ status mặc định.
        }

        throw new Error(
            message,
        );
    }

    return response.json() as Promise<T>;
};

export const autocompleteAddress =
    async ({
        input,
        latitude = null,
        longitude = null,
        accessToken,
        signal,
    }: {
        input: string;
        latitude?: number | null;
        longitude?: number | null;
        accessToken?: AccessToken;
        signal?: AbortSignal;
    }) => {
        const keyword =
            input.trim();

        if (!keyword) {
            return [] as AddressSuggestion[];
        }

        return getJson<
            AddressSuggestion[]
        >(
            "/api/map/geocoding/autocomplete",
            {
                input:
                    keyword,
                latitude,
                longitude,
            },
            accessToken,
            signal,
        );
    };

export const getPlaceDetail =
    async (
        placeId: string,
        accessToken?: AccessToken,
        signal?: AbortSignal,
    ) => {
        return getJson<
            GeocodingLocation
        >(
            "/api/map/geocoding/place-detail",
            {
                placeId:
                    placeId.trim(),
            },
            accessToken,
            signal,
        );
    };

export const forwardGeocode =
    async (
        address: string,
        accessToken?: AccessToken,
        signal?: AbortSignal,
    ) => {
        return getJson<
            GeocodingLocation
        >(
            "/api/map/geocoding/forward",
            {
                address:
                    address.trim(),
            },
            accessToken,
            signal,
        );
    };

export const reverseGeocode =
    async ({
        latitude,
        longitude,
        accessToken,
        signal,
    }: {
        latitude: number;
        longitude: number;
        accessToken?: AccessToken;
        signal?: AbortSignal;
    }) => {
        return getJson<
            GeocodingLocation
        >(
            "/api/map/geocoding/reverse",
            {
                latitude,
                longitude,
            },
            accessToken,
            signal,
        );
    };
