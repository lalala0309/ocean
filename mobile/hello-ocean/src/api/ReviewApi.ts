import apiClient from "./apiClient";

import type {
    MobileFile,
} from "./ServiceApi";

const REVIEW_BASE =
    "/api/reviews";

// =====================================================
// TYPES
// =====================================================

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

// =====================================================
// REVIEW
// =====================================================

export const createReview =
    async (
        payload: {
            userId: number;
            bookingId: number;
            rating: number;
            comment?: string;
            images?: MobileFile[];
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "userId",
            String(
                payload.userId,
            ),
        );

        formData.append(
            "bookingId",
            String(
                payload.bookingId,
            ),
        );

        formData.append(
            "rating",
            String(
                payload.rating,
            ),
        );

        formData.append(
            "comment",
            payload.comment ??
            "",
        );

        payload.images?.forEach(
            (
                file,
            ) => {
                formData.append(
                    "images",
                    file as any,
                );
            },
        );

        const response =
            await apiClient.post(
                REVIEW_BASE,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const getReviewByBookingId =
    async (
        bookingId: number,
    ) => {
        const response =
            await apiClient.get(
                `${REVIEW_BASE}/booking/${bookingId}`,
            );

        return response.data;
    };

export const getReviewsByServiceId =
    async (
        serviceId: number,
        userId?: number | null,
    ) => {
        const response =
            await apiClient.get(
                `${REVIEW_BASE}/service/${serviceId}`,
                {
                    params: {
                        userId:
                            userId ??
                            undefined,
                    },
                },
            );

        return response.data;
    };

export const markReviewHelpful =
    async (
        reviewId: number,
        userId: number,
    ) => {
        const response =
            await apiClient.post(
                `${REVIEW_BASE}/${reviewId}/helpful`,
                {
                    userId,
                },
            );

        return response.data;
    };

export const unmarkReviewHelpful =
    async (
        reviewId: number,
        userId: number,
    ) => {
        const response =
            await apiClient.delete(
                `${REVIEW_BASE}/${reviewId}/helpful`,
                {
                    data: {
                        userId,
                    },
                },
            );

        return response.data;
    };

export const replyReview =
    async (
        reviewId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                `${REVIEW_BASE}/${reviewId}/reply`,
                payload,
            );

        return response.data;
    };

// =====================================================
// STAFF REVIEW
// =====================================================

export const getStaffReviews =
    async (
        staffUserId:
            | number
            | string,
    ): Promise<StaffReview[]> => {
        const response =
            await apiClient.get<
                StaffReview[]
            >(
                `${REVIEW_BASE}/staff/${staffUserId}`,
            );

        return response.data ?? [];
    };
