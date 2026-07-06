import apiClient, { authHeaders } from "./apiClient";

const REVIEW_BASE = "/api/reviews";

export const createReview = async (token, payload) => {
  const formData = new FormData();

  formData.append("userId", payload.userId);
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
