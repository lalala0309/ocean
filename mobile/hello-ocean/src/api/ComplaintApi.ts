import apiClient from "./apiClient";

export type ComplaintEvidence = {
    evidenceId?: number;
    fileUrl?: string | null;
    evidenceUrl?: string | null;
    url?: string | null;
    imageUrl?: string | null;
};

export type ComplaintResponseEvidence = {
    evidenceId?: number;
    fileUrl?: string | null;
};

export type ComplaintResponse = {
    responseId?: number;
    id?: number;
    complaintResponseId?: number;

    responderRole?: string | null;

    message?: string | null;
    content?: string | null;
    responseContent?: string | null;

    evidences?: ComplaintResponseEvidence[];

    createdAt?: string | null;
};

export type ProviderComplaint = {
    complaintId: number;
    bookingId: number;

    customerId?: number | null;
    customerName?: string | null;
    customerAvatarUrl?: string | null;

    providerId?: number | null;
    providerName?: string | null;
    providerAvatarUrl?: string | null;

    title?: string | null;
    description?: string | null;

    complaintType?: string | null;
    priority?: string | null;
    status?: string | null;

    penaltyType?: string | null;
    adminNote?: string | null;

    createdAt?: string | null;

    evidences?: ComplaintEvidence[];
    responses?: ComplaintResponse[];
};

export async function getProviderComplaints(): Promise<
    ProviderComplaint[]
> {
    const response =
        await apiClient.get<ProviderComplaint[]>(
            "/api/complaints/provider",
        );

    return response.data;
}

export type StaffComplaint = ProviderComplaint;

export async function getStaffComplaints(): Promise<
    StaffComplaint[]
> {
    const response =
        await apiClient.get<StaffComplaint[]>(
            "/api/complaints/staff",
        );

    return response.data;
}

export type ComplaintResponsePayload = {
    message: string;
};

export type ComplaintImageFile = {
    uri: string;
    name?: string;
    type?: string;
};

export async function createComplaintResponse(
    complaintId: number,
    payload: ComplaintResponsePayload,
) {
    const response =
        await apiClient.post(
            `/api/complaints/${complaintId}/responses`,
            payload,
        );

    return response.data;
}

export async function uploadResponseEvidences(
    complaintId: number,
    responseId: number,
    files: ComplaintImageFile[],
) {
    const formData =
        new FormData();

    files.forEach(
        (file, index) => {
            formData.append(
                "files",
                {
                    uri: file.uri,
                    name:
                        file.name ??
                        `complaint-response-${Date.now()}-${index}.jpg`,
                    type:
                        file.type ??
                        "image/jpeg",
                } as any,
            );
        },
    );

    const response =
        await apiClient.post(
            `/api/complaints/${complaintId}/responses/${responseId}/evidences`,
            formData,
            {
                headers: {
                    "Content-Type":
                        "multipart/form-data",
                },
            },
        );

    return response.data;
}