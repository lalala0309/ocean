import apiClient from "./apiClient";


export const scanModerationText = async (text) => {
    const response = await apiClient.post(
        "/ai/moderation/text/scan",
        {
            text,
        }
    );

    return response.data;
};


export const scanModerationImage = async (image) => {
    const formData = new FormData();

    formData.append(
        "image",
        image
    );

    const response = await apiClient.post(
        "/ai/moderation/image/scan",
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};
