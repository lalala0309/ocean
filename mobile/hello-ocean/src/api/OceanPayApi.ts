import apiClient from "./apiClient";

// =====================================================
// VÍ OCEANPAY (payment-service, /api/wallet/...)
// Giống api/OceanPayApi.js trên web.
// Ví gắn theo tài khoản đăng nhập, token tự gắn qua apiClient.
// =====================================================

// PENDING_ACTIVATION | ACTIVE | LOCKED
export type OceanWalletStatus = "PENDING_ACTIVATION" | "ACTIVE" | "LOCKED" | string;

export type OceanWallet = {
    walletId?: number | null;
    balance?: number | null;
    status?: OceanWalletStatus | null;
    activated?: boolean | null;
    fullName?: string | null;
    activatedAt?: string | null;
    lockReason?: string | null;
};

export type OceanBankAccount = {
    bankAccountId: number;
    bankAccountXid?: string | null;
    bankCode?: string | null;
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolderName?: string | null;
    active?: boolean | null;
    linkedAt?: string | null;
};

// TOP_UP | WITHDRAW | PAYMENT | REFUND | RECEIVE | ADJUSTMENT
export type OceanTransactionType = string;

// PENDING | SUCCESS | FAILED | EXPIRED
export type OceanTransactionStatus = string;

export type OceanTransaction = {
    transactionId: number;
    transactionType?: OceanTransactionType | null;
    // SEPAY_BANK | QR_TRANSFER | OCEAN_PAYMENT | OCEAN_REFUND | SYSTEM
    source?: string | null;
    amount?: number | null;
    status?: OceanTransactionStatus | null;
    balanceBefore?: number | null;
    balanceAfter?: number | null;
    referenceCode?: string | null;
    externalTransactionId?: string | null;
    bankCode?: string | null;
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolderName?: string | null;
    description?: string | null;
    createdAt?: string | null;
    completedAt?: string | null;
};

// "QR" | "LINKED_BANK"
export type OceanTopUpMethod = "QR" | "LINKED_BANK";

export type OceanTopUp = {
    transactionId: number;
    amount?: number | null;
    status?: OceanTransactionStatus | null;
    source?: string | null;
    method?: OceanTopUpMethod | null;
    referenceCode?: string | null;
    transferContent?: string | null;
    bankAccountId?: number | null;
    bankCode?: string | null;
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolderName?: string | null;
    receiverBankCode?: string | null;
    receiverBankName?: string | null;
    receiverAccountNumber?: string | null;
    receiverAccountName?: string | null;
    qrCodeUrl?: string | null;
    createdAt?: string | null;
    expiresAt?: string | null;
};

export type OceanWithdraw = {
    transactionId: number;
    amount?: number | null;
    status?: OceanTransactionStatus | null;
    referenceCode?: string | null;
    bankAccountId?: number | null;
    bankCode?: string | null;
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolderName?: string | null;
    balanceBefore?: number | null;
    balanceAfter?: number | null;
    createdAt?: string | null;
    completedAt?: string | null;
};

export type OceanBankLink = {
    linkTokenXid?: string | null;
    hostedLinkUrl?: string | null;
    expiresAt?: string | null;
};

export type OceanBankLinkStatus = {
    // PENDING | LINKED | IDENTITY_MISMATCH | IDENTITY_UNAVAILABLE | FAILED | EXPIRED
    status?: string | null;
    message?: string | null;
};

// Ảnh chọn từ máy (expo-image-picker).
export type OceanPickedImage = {
    uri: string;
    name: string;
    type: string;
};

// =====================================================
// VÍ
// =====================================================

export const getMyOceanWallet = async (): Promise<OceanWallet> => {
    const response = await apiClient.get<OceanWallet>("/api/wallet/me");
    return response.data;
};

// =====================================================
// KÍCH HOẠT
// =====================================================

export const sendOceanPayOtp = async () => {
    const response = await apiClient.post("/api/wallet/activation/send-otp", {});
    return response.data;
};

export const verifyOceanPayOtp = async (otp: string) => {
    const response = await apiClient.post("/api/wallet/activation/verify-otp", { otp });
    return response.data;
};

export const completeOceanPayActivation = async (params: {
    fullName: string;
    identificationNumber: string;
    // yyyy-MM-dd
    dateOfBirth: string;
    pin: string;
    confirmPin: string;
    cccdFront: OceanPickedImage;
    cccdBack: OceanPickedImage;
}) => {
    const formData = new FormData();

    formData.append("fullName", params.fullName);
    formData.append("identificationNumber", params.identificationNumber);
    formData.append("dateOfBirth", params.dateOfBirth);
    formData.append("pin", params.pin);
    formData.append("confirmPin", params.confirmPin);

    // React Native gửi file bằng object { uri, name, type }.
    formData.append("cccdFront", params.cccdFront as any);
    formData.append("cccdBack", params.cccdBack as any);

    const response = await apiClient.post("/api/wallet/activation/complete", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
        // Để axios không đổi FormData thành JSON.
        transformRequest: (data) => data,
    });

    return response.data;
};

// =====================================================
// NGÂN HÀNG LIÊN KẾT
// =====================================================

export const getOceanPayBankAccounts = async (): Promise<OceanBankAccount[]> => {
    const response = await apiClient.get("/api/wallet/banks");
    return normalizeList<OceanBankAccount>(response.data, "accounts");
};

export const createOceanPayBankLink = async (): Promise<OceanBankLink> => {
    const response = await apiClient.post("/api/wallet/banks/link", {});
    return response.data;
};

export const getOceanPayBankLinkStatus = async (
    linkTokenXid: string,
): Promise<OceanBankLinkStatus> => {
    const response = await apiClient.get(
        `/api/wallet/banks/link-status/${encodeURIComponent(linkTokenXid)}`,
    );
    return response.data;
};

export const createOceanPayBankUnlink = async (
    bankAccountId: number,
): Promise<OceanBankLink> => {
    const response = await apiClient.post(`/api/wallet/banks/${bankAccountId}/unlink`, {});
    return response.data;
};

// =====================================================
// NẠP TIỀN
// =====================================================

export const createOceanPayTopUp = async (params: {
    amount: number;
    method: OceanTopUpMethod;
    bankAccountId?: number | null;
}): Promise<OceanTopUp> => {
    const body: Record<string, unknown> = {
        amount: Number(params.amount),
        method: params.method,
    };

    if (params.method === "LINKED_BANK" && params.bankAccountId) {
        body.bankAccountId = Number(params.bankAccountId);
    }

    const response = await apiClient.post<OceanTopUp>("/api/wallet/top-up", body);
    return response.data;
};

// Có phiên nạp đang chờ: 200 + dữ liệu. Không có: 204 (trả null).
export const getPendingOceanPayTopUp = async (): Promise<OceanTopUp | null> => {
    const response = await apiClient.get<OceanTopUp>("/api/wallet/top-up/pending");

    if (response.status === 204 || !response.data) {
        return null;
    }

    const status = String(response.data?.status || "").trim().toUpperCase();

    return status === "PENDING" ? response.data : null;
};

export const getOceanPayTopUpStatus = async (transactionId: number): Promise<OceanTopUp> => {
    const response = await apiClient.get<OceanTopUp>(`/api/wallet/top-up/${transactionId}`);
    return response.data;
};

// =====================================================
// RÚT TIỀN
// =====================================================

export const createOceanPayWithdraw = async (payload: {
    amount: number;
    bankAccountId: number;
    pin: string;
}): Promise<OceanWithdraw> => {
    const response = await apiClient.post<OceanWithdraw>("/api/wallet/withdraw", payload);
    return response.data;
};

export const getOceanPayWithdrawStatus = async (
    transactionId: number,
): Promise<OceanWithdraw> => {
    const response = await apiClient.get<OceanWithdraw>(`/api/wallet/withdraw/${transactionId}`);
    return response.data;
};

// =====================================================
// LỊCH SỬ GIAO DỊCH
// =====================================================

export const getOceanPayTransactions = async ({
    page = 0,
    size = 50,
}: { page?: number; size?: number } = {}): Promise<OceanTransaction[]> => {
    const response = await apiClient.get("/api/wallet/transactions", {
        params: { page, size },
    });

    return normalizeList<OceanTransaction>(response.data, "transactions");
};

export const getOceanPayTransactionDetail = async (
    transactionId: number,
): Promise<OceanTransaction> => {
    const response = await apiClient.get<OceanTransaction>(
        `/api/wallet/transactions/${transactionId}`,
    );
    return response.data;
};

// Lịch sử chính chỉ hiện giao dịch đã xong: SUCCESS hoặc FAILED (giống web).
export const filterOceanPayHistory = (list: OceanTransaction[]) =>
    list.filter((item) => {
        const status = String(item?.status || "").trim().toUpperCase();
        return status === "SUCCESS" || status === "FAILED";
    });

// =====================================================
// TIỆN ÍCH
// =====================================================

function normalizeList<T>(data: any, extraKey: string): T[] {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.[extraKey])) return data[extraKey];
    if (Array.isArray(data?.data)) return data.data;
    return [];
}

export const getOceanPayErrorMessage = (
    error: any,
    fallback = "Đã xảy ra lỗi. Vui lòng thử lại.",
): string => {
    const data = error?.response?.data;

    if (typeof data === "string" && data.trim()) {
        return data;
    }

    return data?.message || data?.error || error?.message || fallback;
};
