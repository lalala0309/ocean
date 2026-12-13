
import { parseApiTimestamp } from "../utils/dateTime";
import apiClient, { authHeaders } from "./apiClient";

const REVIEW_BASE = "/api/reviews";

// =====================================================
// TẠO ĐÁNH GIÁ
// =====================================================

export const createReview = async (token, payload) => {
    const formData = new FormData();

    formData.append("bookingId", payload.bookingId);
    formData.append("rating", payload.rating);
    formData.append("comment", payload.comment || "");

    if (payload.images && payload.images.length > 0) {
        payload.images.forEach((file) => {
            formData.append("images", file);
        });
    }

    const response = await apiClient.post(
        REVIEW_BASE,
        formData,
        {
            headers: {
                ...authHeaders(token),
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};

// =====================================================
// TRUY VẤN ĐÁNH GIÁ
// =====================================================

// Lấy đánh giá theo đơn dịch vụ.
export const getReviewByBookingId = async (
    token,
    bookingId
) => {
    const response = await apiClient.get(
        `${REVIEW_BASE}/booking/${bookingId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Lấy đánh giá của khách hàng đối với đơn dịch vụ.
export const getMyReviewByBookingId = async (
    token,
    bookingId,
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${REVIEW_BASE}/me/booking/${bookingId}`,
        {
            headers: authHeaders(token),
            signal,
        }
    );

    return response.data;
};

// Lấy danh sách đánh giá của dịch vụ.
export const getReviewsByServiceId = async (
    token,
    serviceId,
    userId
) => {
    const response = await apiClient.get(
        `${REVIEW_BASE}/service/${serviceId}`,
        {
            params: { userId },
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Lấy danh sách đánh giá của nhân viên.
export const getStaffReviews = async (
    token,
    staffUserId
) => {
    const response = await apiClient.get(
        `${REVIEW_BASE}/staff/${staffUserId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Lấy số lượng đánh giá của người dùng hiện tại.
export const getMyReviewCount = async (token) => {
    const response = await apiClient.get(
        `${REVIEW_BASE}/me/count`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// =====================================================
// TƯƠNG TÁC VỚI ĐÁNH GIÁ
// =====================================================

// Đánh dấu đánh giá hữu ích.
export const markReviewHelpful = async (
    token,
    reviewId,
    userId
) => {
    const response = await apiClient.post(
        `${REVIEW_BASE}/${reviewId}/helpful`,
        { userId },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Bỏ đánh dấu đánh giá hữu ích.
export const unmarkReviewHelpful = async (
    token,
    reviewId,
    userId
) => {
    const response = await apiClient.delete(
        `${REVIEW_BASE}/${reviewId}/helpful`,
        {
            data: { userId },
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Phản hồi đánh giá.
export const replyReview = async (
    token,
    reviewId,
    payload
) => {
    const response = await apiClient.post(
        `${REVIEW_BASE}/${reviewId}/reply`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// =====================================================
// KIỂM TRA ĐIỀU KIỆN ĐÁNH GIÁ
// =====================================================

export const getReviewEligibility = async (
    token,
    bookingId,
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${REVIEW_BASE}/me/booking/${bookingId}/eligibility`,
        {
            headers: authHeaders(token),
            signal,
        }
    );

    return response.data;
};

// =====================================================
// XỬ LÝ THỜI HẠN ĐÁNH GIÁ
// =====================================================

// Tính thời gian đánh giá còn lại dựa trên thời gian backend
// và khoảng thời gian đã trôi qua kể từ khi nhận phản hồi.
export const getReviewRemainingMs = (
    eligibility,
    now = Date.now()
) => {
    if (
        !eligibility?.reviewDeadline ||
        !eligibility?.checkedAt ||
        !Number.isFinite(eligibility.receivedAt) ||
        !Number.isFinite(now)
    ) {
        return null;
    }

    // Chuẩn hóa timestamp theo cấu hình múi giờ của backend.
    const deadline = parseApiTimestamp(
        eligibility.reviewDeadline
    );

    const checkedAt = parseApiTimestamp(
        eligibility.checkedAt
    );

    if (
        !Number.isFinite(deadline) ||
        !Number.isFinite(checkedAt)
    ) {
        return null;
    }

    const elapsedMs = Math.max(
        0,
        now - eligibility.receivedAt
    );

    return Math.max(
        0,
        deadline - checkedAt - elapsedMs
    );
};

// Định dạng thời gian đánh giá còn lại để hiển thị.
export const formatReviewRemaining = (
    eligibility,
    now = Date.now()
) => {
    const remaining = getReviewRemainingMs(
        eligibility,
        now
    );

    if (remaining === null) {
        return "Chưa xác định thời hạn";
    }

    if (remaining <= 0) {
        return "Đã hết thời hạn đánh giá";
    }

    const minutes = Math.ceil(
        remaining / 60000
    );

    const days = Math.floor(
        minutes / 1440
    );

    const hours = Math.floor(
        (minutes % 1440) / 60
    );

    if (days > 0) {
        return `Còn ${days} ngày ${hours} giờ để đánh giá`;
    }

    if (hours > 0) {
        return `Còn ${hours} giờ ${minutes % 60} phút để đánh giá`;
    }

    return `Còn ${minutes} phút để đánh giá`;
};
