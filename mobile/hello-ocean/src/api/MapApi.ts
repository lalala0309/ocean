import apiClient from "./apiClient";

export type GpsLocationRequest = {
    bookingId: number;
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    speed?: number | null;
    heading?: number | null;
    source: "REAL" | "DEMO";
};

export type TrackingLocation = {
    bookingId?: number;
    latitude?: number;
    longitude?: number;
    accuracy?: number | null;
    speed?: number | null;
    heading?: number | null;
    source?: string;
};

export type ProviderEmployeeLocation = {
    userId: number;
    providerId?: number | null;
    displayName?: string | null;
    avatarUrl?: string | null;
    workStatus?: string | null;
    trackingStatus?: string | null;
    bookingId?: number | null;
    hasLocation?: boolean;
    latitude?: number | null;
    longitude?: number | null;
    updatedAt?: string | null;
    isLive?: boolean;
};

export type TrackingInitResponse = {
    bookingId?: number;
    customerLatitude?: number | null;
    customerLongitude?: number | null;
    moverUserId?: number | null;
    moverType?: string | null;
    latestLocation?:
        | TrackingLocation
        | string
        | null;
};

export async function sendTrackingLocation(
    payload: GpsLocationRequest,
): Promise<TrackingLocation> {
    const response =
        await apiClient.post<TrackingLocation>(
            "/api/map/test/tracking/location",
            payload,
        );

    return response.data;
}

export async function getTrackingInit(
    bookingId: number,
): Promise<TrackingInitResponse> {
    const response =
        await apiClient.get<TrackingInitResponse>(
            `/api/map/tracking/${bookingId}/init`,
        );

    return response.data;
}

export async function getProviderEmployeeLocations():
    Promise<ProviderEmployeeLocation[]> {

    const response =
        await apiClient.get<ProviderEmployeeLocation[]>(
            "/api/map/provider/employees/locations",
        );

    return Array.isArray(response.data)
        ? response.data
        : [];
}