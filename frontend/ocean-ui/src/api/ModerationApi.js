import axios from "axios";

const AI_BASE_URL = "http://localhost:9000";

export const scanModerationText = async (text) => {
    const response = await axios.post(
        `${AI_BASE_URL}/ai/moderation/text/scan`,
        {
            text,
        }
    );

    return response.data;
};

export const scanModerationImage = async (image) => {
    const formData = new FormData();

    formData.append("image", image);

    const response = await axios.post(
        `${AI_BASE_URL}/ai/moderation/image/scan`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};
