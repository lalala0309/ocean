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