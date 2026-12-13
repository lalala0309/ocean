import apiClient, { getAuthHeaders } from "./apiClient";

export type BookingTerms = {
    id?: number;
    type: string;
    version: string;
    content: string;
    title?: string;
    effectiveDate?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
};

export const getCurrentBookingTerms = async (
    signal?: AbortSignal,
): Promise<BookingTerms> => {
    const response = await apiClient.get<BookingTerms>(
        "/api/bookings/terms/current",
        {
            headers: await getAuthHeaders(),
            signal,
        },
    );
    return response.data;
};
