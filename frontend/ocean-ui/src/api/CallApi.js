import apiClient, {
  authHeaders,
} from "./apiClient";

const getToken = () =>
  localStorage.getItem("token");

export const createCallSession = async (
  bookingId,
  callType = "AUDIO"
) => {
  if (!bookingId) {
    throw new Error("Thiếu bookingId");
  }

  const token = getToken();

  const response = await apiClient.post(
    "/api/calls",
    {
      bookingId,
      callType,
    },
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

export const getCallSession = async (
  callSessionId
) => {
  if (!callSessionId) {
    throw new Error(
      "Thiếu callSessionId"
    );
  }

  const token = getToken();

  const response = await apiClient.get(
    `/api/calls/${callSessionId}`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

export const getBookingCallHistory = async (
  bookingId
) => {
  if (!bookingId) {
    throw new Error("Thiếu bookingId");
  }

  const token = getToken();

  const response = await apiClient.get(
    `/api/calls/booking/${bookingId}`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};


export const getMyActiveCall =
    async () => {
        const token =
            localStorage.getItem(
                "token"
            );

        const response =
            await apiClient.get(
                "/api/calls/active",
                {
                    headers:
                        authHeaders(token),
                }
            );

        /*
         * Backend trả 204 khi không có cuộc gọi.
         */
        return response.data || null;
    };