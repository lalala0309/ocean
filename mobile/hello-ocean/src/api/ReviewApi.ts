import apiClient, {
    authHeaders,
    getAuthHeaders,
} from "./apiClient";
import { getAuthSession } from "../storage/authStorage";
import type { MobileFile } from "./ServiceApi";

const REVIEW_BASE = "/api/reviews";

export interface CreateReviewPayload {
    bookingId: number;
    rating: number;
    comment?: string;
    images?: MobileFile[];
    userId?: number;
}

export interface ReviewResponse {
    reviewId: number;
    bookingId: number;
    userId?: number | null;
    customerId?: number | null;
    customerName?: string | null;
    providerId?: number | null;
    serviceId?: number | null;
    serviceName?: string | null;
    packageId?: number | null;
    packageName?: string | null;
    rating: number;
    comment?: string | null;
    imageUrls?: string[];
    helpfulCount?: number;
    isHelpful?: boolean;
    helpfulByCurrentUser?: boolean;
    displayName?: string | null;
    variant?: string | null;
    status?: string | null;
    reply?: string | null;
    replyAt?: string | null;
    createdAt?: string | null;
    moderationStatus?: string | null;
}

export interface StaffReview {
    reviewId: number;
    bookingId: number;
    customerName?: string | null;
    customerId?: number | null;
    rating: number;
    comment?: string | null;
    reply?: string | null;
    replyAt?: string | null;
    createdAt?: string | null;
    serviceName?: string | null;
    packageName?: string | null;
    serviceImage?: string | null;
    reviewImages?: string[];
    imageUrls?: string[];
    moderationStatus?: string | null;
}

export interface ReviewEligibility {
    bookingId: number;
    reviewed: boolean;
    canReview: boolean;
    reviewExpired: boolean;
    completedAt: string | null;
    reviewDeadline: string | null;
    checkedAt: string;
    reason: string | null;
}

export async function getReviewEligibility(
    bookingId: number,
    signal?: AbortSignal,
): Promise<ReviewEligibility> {
    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
        throw new Error("Mã đơn không hợp lệ.");
    }
    const { data } = await apiClient.get<ReviewEligibility>(
        `${REVIEW_BASE}/me/booking/${bookingId}/eligibility`,
        {
            headers: await getAuthHeaders(),
            signal,
        },
    );
    if (
        Number(data?.bookingId) !== bookingId ||
        typeof data.canReview !== "boolean" ||
        typeof data.reviewed !== "boolean" ||
        typeof data.reviewExpired !== "boolean"
    ) {
        throw new Error("Dữ liệu quyền đánh giá không hợp lệ.");
    }
    return data;
}

export const createReview = async (
    payload: CreateReviewPayload,
): Promise<ReviewResponse> => {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("bookingId", String(payload.bookingId));
    formData.append("rating", String(payload.rating));
    formData.append("comment", payload.comment ?? "");
    payload.images?.forEach((file, index) => {
        formData.append("images", {
            uri: file.uri,
            name: file.name ?? `review-${Date.now()}-${index}.jpg`,
            type: file.type ?? "image/jpeg",
        } as any);
    });
    const { data } = await apiClient.post<ReviewResponse>(
        REVIEW_BASE,
        formData,
        {
            headers: {
                ...headers,
                "Content-Type": "multipart/form-data",
            },
        },
    );
    return data;
};

export const getReviewByBookingId = async (bookingId: number) => {
    const { data } = await apiClient.get(
        `${REVIEW_BASE}/booking/${bookingId}`,
        { headers: await getAuthHeaders() },
    );
    return data;
};

/**
 * Staff / provider xem đánh giá khách để lại cho một đơn.
 * Backend trả 404 khi đơn chưa có đánh giá → trả về null.
 */
export const getCustomerReviewOfBooking = async (
    bookingId: number,
    signal?: AbortSignal,
): Promise<ReviewResponse | null> => {
    try {
        const { data } = await apiClient.get<ReviewResponse>(
            `${REVIEW_BASE}/booking/${bookingId}`,
            { headers: await getAuthHeaders(), signal },
        );
        return data ?? null;
    } catch (error: any) {
        if (error?.response?.status === 404) {
            return null;
        }
        throw error;
    }
};

export const getMyReviewByBookingId = async (
    bookingId: number,
    signal?: AbortSignal,
): Promise<ReviewResponse | null> => {
    try {
        const response = await apiClient.get<ReviewResponse>(
            `${REVIEW_BASE}/me/booking/${bookingId}`,
            {
                headers: await getAuthHeaders(),
                signal,
            },
        );
        return response.data ?? null;
    } catch (error: any) {
        if (error?.response?.status === 404) return null;
        throw error;
    }
};

// Giống Web: gửi Bearer Token nếu có phiên đăng nhập.
// Vẫn giữ quyền đọc công khai và chữ ký hàm cũ cho các màn hình khác.
export const getReviewsByServiceId = async (
    serviceId: number,
    userId?: number | null,
) => {
    const session = await getAuthSession();
    const token = session?.accessToken;
    const { data } = await apiClient.get(
        `${REVIEW_BASE}/service/${serviceId}`,
        {
            params: { userId: token ? userId ?? undefined : undefined },
            ...(token ? { headers: authHeaders(token) } : {}),
        },
    );
    return data;
};

export const markReviewHelpful = async (
    reviewId: number,
    userId: number,
) => {
    const { data } = await apiClient.post(
        `${REVIEW_BASE}/${reviewId}/helpful`,
        { userId },
        { headers: await getAuthHeaders() },
    );
    return data;
};

export const unmarkReviewHelpful = async (
    reviewId: number,
    userId: number,
) => {
    const { data } = await apiClient.delete(
        `${REVIEW_BASE}/${reviewId}/helpful`,
        {
            headers: await getAuthHeaders(),
            data: { userId },
        },
    );
    return data;
};

export const replyReview = async (
    reviewId: number,
    payload: any,
) => {
    const { data } = await apiClient.post(
        `${REVIEW_BASE}/${reviewId}/reply`,
        payload,
        { headers: await getAuthHeaders() },
    );
    return data;
};

export const getStaffReviews = async (
    staffUserId: number | string,
): Promise<StaffReview[]> => {
    const { data } = await apiClient.get<StaffReview[]>(
        `${REVIEW_BASE}/staff/${staffUserId}`,
        { headers: await getAuthHeaders() },
    );
    return data ?? [];
};

export const getMyReviewCount = async () => {
    const { data } = await apiClient.get(
        `${REVIEW_BASE}/me/count`,
        { headers: await getAuthHeaders() },
    );
    return data;
};

export type StaffRatingSummary = {
    ratingAvg: number;
    ratingCount: number;
};

export const summarizeStaffReviews = (
    reviews: StaffReview[],
): StaffRatingSummary => {
    const valid = (reviews ?? []).filter((review) => {
        const rating = Number(review?.rating);
        return rating >= 1 && rating <= 5;
    });

    const ratingCount = valid.length;

    const total = valid.reduce(
        (sum, review) => sum + Number(review.rating),
        0,
    );

    return {
        ratingAvg: ratingCount > 0
            ? Math.round((total / ratingCount) * 10) / 10
            : 0,
        ratingCount,
    };
};

export const getStaffRatingSummary = async (
    staffUserId: number | string,
): Promise<StaffRatingSummary> =>
    summarizeStaffReviews(await getStaffReviews(staffUserId));