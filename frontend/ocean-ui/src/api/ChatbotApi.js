import apiClient from "./apiClient";

const getToken = () => {
  return localStorage.getItem("token");
};

export const ChatbotApi = {
  sendMessage: async (body) => {
    const token = getToken();

    const response = await apiClient.post(
      "/api/chatbot/message",
      {
        sessionId: body.sessionId,
        message: body.message,
        latitude: body.latitude,
        longitude: body.longitude,
        action: body.action,
        payload: body.payload,
      },
      {
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      }
    );

    return response.data;
  },
};

export default ChatbotApi;