import apiClient from "./apiClient";

const getToken = () => {
  return localStorage.getItem("token");
};

export const ChatbotApi = {
  sendMessage: async ({ sessionId, message, latitude, longitude }) => {
    const token = getToken();

    const response = await apiClient.post(
      "/api/chatbot/message",
      {
        sessionId,
        message,
        latitude,
        longitude,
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