import apiClient, {
    getAuthHeaders,
} from "./apiClient";

import axios from "axios";

// =====================================================
// TYPES
// =====================================================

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

// =====================================================
// LẤY ĐIỀU KHOẢN ĐẶT DỊCH VỤ HIỆN TẠI
// =====================================================

export const getCurrentBookingTerms = async (
    signal?: AbortSignal,
): Promise<BookingTerms> => {
    try {
        const response =
            await apiClient.get<BookingTerms>(
                "/api/bookings/terms/current",
                {
                    headers: await getAuthHeaders(),
                    signal,
                },
            );

        console.log(
            "BOOKING TERMS API RESPONSE:",
            response.data,
        );

        return response.data;
    } catch (error) {
        if (axios.isCancel(error)) {
            throw error;
        }

        if (axios.isAxiosError(error)) {
            console.error(
                "BOOKING TERMS API ERROR:",
                {
                    url: error.config?.url,
                    baseURL: error.config?.baseURL,
                    status: error.response?.status,
                    data: error.response?.data,
                    message: error.message,
                },
            );
        } else {
            console.error(
                "BOOKING TERMS API ERROR:",
                error,
            );
        }

        throw error;
    }
};