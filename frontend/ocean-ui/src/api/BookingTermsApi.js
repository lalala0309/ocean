
import apiClient from "./apiClient";

// =========================================
// LẤY ĐIỀU KHOẢN ĐẶT DỊCH VỤ HIỆN TẠI
// =========================================

export const getCurrentBookingTerms = async () => {
    try {
        const response = await apiClient.get(
            "/api/bookings/terms/current"
        );

        console.log(
            "BOOKING TERMS API RESPONSE:",
            response.data
        );

        return response.data;
    } catch (error) {
        console.error(
            "BOOKING TERMS API ERROR:",
            {
                url: error.config?.url,
                baseURL: error.config?.baseURL,
                status: error.response?.status,
                data: error.response?.data,
                message: error.message,
            }
        );

        throw error;
    }
};
