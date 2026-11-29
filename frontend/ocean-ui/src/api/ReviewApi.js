import apiClient, { authHeaders } from "./apiClient";

const REVIEW_BASE = "/api/reviews";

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

  const response = await apiClient.post(REVIEW_BASE, formData, {
    headers: {
      ...authHeaders(token),
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const getReviewByBookingId = async (token, bookingId) => {
  const response = await apiClient.get(`${REVIEW_BASE}/booking/${bookingId}`, {
    headers: authHeaders(token),
  });

  return response.data;
};

// =====================================================
// GET MY REVIEW BY BOOKING
// =====================================================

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
// export const getReviewsByServiceId = async (token, serviceId) => {
//   const response = await apiClient.get(`${REVIEW_BASE}/service/${serviceId}`, {
//     headers: authHeaders(token),
//   });

//   return response.data;
// };


export const getReviewsByServiceId = async (token, serviceId, userId) => {
  const response = await apiClient.get(`${REVIEW_BASE}/service/${serviceId}`, {
    params: { userId },
    headers: authHeaders(token),
  });

  return response.data;
};

export const markReviewHelpful = async (token, reviewId, userId) => {
  const response = await apiClient.post(
    `${REVIEW_BASE}/${reviewId}/helpful`,
    { userId },
    { headers: authHeaders(token) }
  );

  return response.data;
};

export const unmarkReviewHelpful = async (token, reviewId, userId) => {
  const response = await apiClient.delete(
    `${REVIEW_BASE}/${reviewId}/helpful`,
    {
      data: { userId },
      headers: authHeaders(token),
    }
  );

  return response.data;
};


export const replyReview = async (token, reviewId, payload) => {
  const response = await apiClient.post(
    `${REVIEW_BASE}/${reviewId}/reply`,
    payload,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};


export const getStaffReviews = async (token, staffUserId) => {
  const response = await apiClient.get(`${REVIEW_BASE}/staff/${staffUserId}`, {
    headers: authHeaders(token),
  });

  return response.data;
};

// =====================================================
// GET MY REVIEW COUNT
// =====================================================

export const getMyReviewCount = async (token) => {
  const response = await apiClient.get(
    "/api/reviews/me/count",
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

// =====================================================
// CHECK REVIEW ELIGIBILITY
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
// REVIEW DEADLINE HELPERS
// =====================================================

export const getReviewRemainingMs = (
  eligibility,
  now = Date.now()
) => {
  if (
    !eligibility?.reviewDeadline ||
    !eligibility?.checkedAt ||
    !Number.isFinite(eligibility.receivedAt)
  ) {
    return null;
  }

  const deadline = new Date(
    eligibility.reviewDeadline
  ).getTime();

  const checkedAt = new Date(
    eligibility.checkedAt
  ).getTime();

  if (
    !Number.isFinite(deadline) ||
    !Number.isFinite(checkedAt)
  ) {
    return null;
  }

  return Math.max(
    0,
    deadline - checkedAt -
      Math.max(0, now - eligibility.receivedAt)
  );
};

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

  const minutes = Math.ceil(remaining / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);

  if (days > 0) {
    return `Còn ${days} ngày ${hours} giờ để đánh giá`;
  }

  if (hours > 0) {
    return `Còn ${hours} giờ ${minutes % 60} phút để đánh giá`;
  }

  return `Còn ${minutes} phút để đánh giá`;
};