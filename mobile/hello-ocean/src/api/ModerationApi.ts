import axios from "axios";
import type { MobileFile } from "./ChatApi";

const AI_BASE_URL =
  process.env.EXPO_PUBLIC_AI_BASE_URL ?? "http://192.168.1.227:9000";

export const scanModerationText = async (text: string) => {
  const response = await axios.post(`${AI_BASE_URL}/ai/moderation/text/scan`, { text });
  return response.data;
};

export const scanModerationImage = async (image: MobileFile) => {
  const formData = new FormData();
  formData.append("image", {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as any);

  const response = await axios.post(`${AI_BASE_URL}/ai/moderation/image/scan`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
};
