import apiClient from "./apiClient";

// =====================================================
// AUTOCOMPLETE
// =====================================================

export const autocompleteAddress = async ({
    input,
    latitude = null,
    longitude = null,
    signal,
}) => {
    const params = {
        input: (input || "").trim(),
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

    const response = await apiClient.get(
        "/api/map/geocoding/autocomplete",
        {
            params,
            signal,
        }
    );

    return response.data;
};

// =====================================================
// PLACE DETAIL
// =====================================================

export const getPlaceDetail = async (
    placeId,
    signal
) => {
    const response = await apiClient.get(
        "/api/map/geocoding/place-detail",
        {
            params: {
                placeId: (placeId || "").trim(),
            },
            signal,
        }
    );

    return response.data;
};

// =====================================================
// FORWARD GEOCODE
// ADDRESS -> LAT/LNG
// =====================================================

export const forwardGeocode = async (
    address,
    signal
) => {
    const response = await apiClient.get(
        "/api/map/geocoding/forward",
        {
            params: {
                address: (address || "").trim(),
            },
            signal,
        }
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
    signal,
}) => {
    const response = await apiClient.get(
        "/api/map/geocoding/reverse",
        {
            params: {
                latitude: Number(latitude),
                longitude: Number(longitude),
            },
            signal,
        }
    );

    return response.data;
};