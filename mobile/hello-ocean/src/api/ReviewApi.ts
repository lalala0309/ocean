import apiClient from "./apiClient";

const REVIEW_BASE = "/api/reviews";

export interface StaffReview {
    reviewId: number;
    bookingId: number;

    customerName?: string | null;

    rating: number;
    comment?: string | null;
    reply?: string | null;

    createdAt?: string | null;

    serviceName?: string | null;
    packageName?: string | null;
    serviceImage?: string | null;

    reviewImages?: string[];
}

export async function getStaffReviews(
    staffUserId: number | string,
): Promise<StaffReview[]> {
    const response =
        await apiClient.get<StaffReview[]>(
            `${REVIEW_BASE}/staff/${staffUserId}`,
        );

    return response.data ?? [];
}