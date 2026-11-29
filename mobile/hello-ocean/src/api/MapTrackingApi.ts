
import apiClient, {
    getAuthHeaders,
} from "./apiClient";

// ==================================================
// TYPES
// ==================================================

export type TrackingSource = "REAL" | "DEMO";

export interface TrackingLocation {
    bookingId?: number;
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    speed?: number | null;
    heading?: number | null;
    source?: TrackingSource;
    updatedAt?: string;
    timestamp?: number;
    sentAt?: number;
}

export interface TrackingInit {
    bookingId: number;

    customerLatitude: number;
    customerLongitude: number;

    moverUserId?: number | null;
    moverType?: string | null;

    latestLocation?:
        | TrackingLocation
        | string
        | null;
}

export interface TrackingLocationRequest {
    bookingId: number;
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    speed?: number | null;
    heading?: number | null;
    source?: TrackingSource;
}

// ==================================================
// KHỞI TẠO THEO DÕI ĐƠN ĐẶT
// ==================================================

export const getTrackingInit = async (
    bookingId: number,
): Promise<TrackingInit> => {
    const response = await apiClient.get<TrackingInit>(
        `/api/map/tracking/${bookingId}/init`,
        {
            headers: await getAuthHeaders(),
        },
    );

    return response.data;
};

// ==================================================
// KIỂM TRA ĐIỀU KIỆN ĐẾN ĐỊA ĐIỂM
// ==================================================

export const checkArrivalEligibility = async (
    bookingId: number,
) => {
    const response = await apiClient.get(
        `/api/map/tracking/${bookingId}/arrival-check`,
        {
            headers: await getAuthHeaders(),
        },
    );

    return response.data;
};

// ==================================================
// GỬI VỊ TRÍ GPS QUA API KIỂM THỬ
// ==================================================

export const sendTrackingLocation = async (
    payload: TrackingLocationRequest,
) => {
    const response = await apiClient.post(
        "/api/map/test/tracking/location",
        payload,
        {
            headers: await getAuthHeaders(),
        },
    );

    return response.data;
};

// ==================================================
// LẤY DANH SÁCH VỊ TRÍ NHÂN VIÊN CỦA PROVIDER
// ==================================================

export const getProviderEmployeeLocations = async () => {
    const response = await apiClient.get(
        "/api/map/provider/employees/locations",
        {
            headers: await getAuthHeaders(),
        },
    );

    return response.data;
};
