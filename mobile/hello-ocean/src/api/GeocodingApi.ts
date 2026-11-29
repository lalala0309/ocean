import apiClient, {
    getAuthHeaders,
} from "./apiClient";

// =====================================================
// TYPES
// =====================================================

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

type AccessToken = string | null | undefined;

// =====================================================
// AUTH HEADERS
// =====================================================

const resolveHeaders = async (
    accessToken?: AccessToken,
) => {
    if (accessToken) {
        return {
            Authorization: `Bearer ${accessToken}`,
        };
    }

    return getAuthHeaders();
};

// =====================================================
// AUTOCOMPLETE
// =====================================================

export const autocompleteAddress = async ({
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
}): Promise<AddressSuggestion[]> => {
    const keyword = (input || "").trim();

    if (!keyword) {
        return [];
    }

    const params: {
        input: string;
        latitude?: number;
        longitude?: number;
    } = {
        input: keyword,
    };

    if (
        latitude != null &&
        longitude != null &&
        Number.isFinite(Number(latitude)) &&
        Number.isFinite(Number(longitude))
    ) {
        params.latitude = Number(latitude);
        params.longitude = Number(longitude);
    }

    const response = await apiClient.get<
        AddressSuggestion[]
    >(
        "/api/map/geocoding/autocomplete",
        {
            params,
            headers: await resolveHeaders(accessToken),
            signal,
        },
    );

    return response.data;
};

// =====================================================
// PLACE DETAIL
// =====================================================

export const getPlaceDetail = async (
    placeId: string,
    accessTokenOrSignal?: AccessToken | AbortSignal,
    signal?: AbortSignal,
): Promise<GeocodingLocation> => {
    const accessToken =
        typeof accessTokenOrSignal === "string"
            ? accessTokenOrSignal
            : undefined;

    const requestSignal =
        typeof accessTokenOrSignal === "object" &&
        accessTokenOrSignal !== null
            ? accessTokenOrSignal
            : signal;

    const response = await apiClient.get<
        GeocodingLocation
    >(
        "/api/map/geocoding/place-detail",
        {
            params: {
                placeId: (placeId || "").trim(),
            },
            headers: await resolveHeaders(accessToken),
            signal: requestSignal,
        },
    );

    return response.data;
};

// =====================================================
// FORWARD GEOCODE
// ADDRESS -> LAT/LNG
// =====================================================

export const forwardGeocode = async (
    address: string,
    accessTokenOrSignal?: AccessToken | AbortSignal,
    signal?: AbortSignal,
): Promise<GeocodingLocation> => {
    const accessToken =
        typeof accessTokenOrSignal === "string"
            ? accessTokenOrSignal
            : undefined;

    const requestSignal =
        typeof accessTokenOrSignal === "object" &&
        accessTokenOrSignal !== null
            ? accessTokenOrSignal
            : signal;

    const response = await apiClient.get<
        GeocodingLocation
    >(
        "/api/map/geocoding/forward",
        {
            params: {
                address: (address || "").trim(),
            },
            headers: await resolveHeaders(accessToken),
            signal: requestSignal,
        },
    );

    return response.data;
};

// =====================================================
// REVERSE GEOCODE
// LAT/LNG -> ADDRESS
// =====================================================

export const reverseGeocode = async ({
    latitude,
    longitude,
    accessToken,
    signal,
}: {
    latitude: number;
    longitude: number;
    accessToken?: AccessToken;
    signal?: AbortSignal;
}): Promise<GeocodingLocation> => {
    const response = await apiClient.get<
        GeocodingLocation
    >(
        "/api/map/geocoding/reverse",
        {
            params: {
                latitude: Number(latitude),
                longitude: Number(longitude),
            },
            headers: await resolveHeaders(accessToken),
            signal,
        },
    );

    return response.data;
};