import type {
    UserRole,
} from "../constants/roles";
import apiClient, {
    authHeaders,
} from "./apiClient";

import { getAuthSession } from "../storage/authStorage";

// Xác thực tài khoản đang đăng nhập trước khi sửa hồ sơ.
const ownProfileHeaders = async (authId: number) => {
    const session = await getAuthSession();
    if (!session?.accessToken || Number(session.user.authId) !== Number(authId)) {
        throw new Error("Phiên đăng nhập hoặc tài khoản không hợp lệ.");
    }
    return authHeaders(session.accessToken);
};

const AUTH_BASE = "/api/auth";

export type LoginRequest = {
    email: string;
    password: string;
    latitude?: number;
    longitude?: number;
};

export type RegisterRequest = {
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: "Nam" | "Nữ";
    password: string;
};

export type GoogleLoginRequest = {
    idToken: string;
    latitude?: number;
    longitude?: number;
};

export type AuthUser = {
    authId?: number;
    id?: number;
    email?: string;
    fullName?: string;
    phone?: string;
    avatarUrl?: string | null;
    role: UserRole;
};

export type AuthResponse = {
    accessToken?: string;
    refreshToken?: string;
    token?: string;

    authId?: number;
    id?: number;
    email?: string;
    fullName?: string;
    phone?: string;
    avatarUrl?: string | null;
    role?: UserRole | string;

    user?: Partial<AuthUser>;

    message?: string;
};

export async function login(
    payload: LoginRequest,
): Promise<AuthResponse> {
    const response =
        await apiClient.post<AuthResponse>(
            `${AUTH_BASE}/login`,
            payload,
        );

    return response.data;
}

export async function loginWithGoogle(
    payload: GoogleLoginRequest,
): Promise<AuthResponse> {
    const response =
        await apiClient.post<AuthResponse>(
            `${AUTH_BASE}/google`,
            payload,
        );

    return response.data;
}

export async function register(
    payload: RegisterRequest,
): Promise<AuthResponse | string> {
    const response = await apiClient.post<
        AuthResponse | string
    >(`${AUTH_BASE}/register`, payload);

    return response.data;
}

export type UpdateOwnerInfoPayload = {
    fullName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    avatarUrl?: string;
};

export async function updateOwnerInfo(
    authId: number,
    payload: UpdateOwnerInfoPayload,
) {
    const response =
        await apiClient.put(
            "/api/users/profile",
            payload,
                { headers: await ownProfileHeaders(authId) },
            );

    return response.data;
}

// =====================================================
// ACCOUNT DELETION
// =====================================================

export type DeletionBlocker = {
    code?: string;
    message?: string;
    description?: string;
    reason?: string;
    label?: string;
    count?: number;
};

export type DeletionEligibility = {
    eligible: boolean;
    checksComplete: boolean;
    blockers?: (
        string | DeletionBlocker
    )[];
    checkedAt?: string;
};

/**
 * Kiểm tra điều kiện xóa tài khoản.
 */
export const getAccountDeletionEligibility = async (
    token: string,
): Promise<DeletionEligibility> => {
    const response = await apiClient.get(
        `${AUTH_BASE}/me/deletion-eligibility`,
        {
            headers: authHeaders(token),
        },
    );

    const result =
        response.data?.data ??
        response.data;

    if (
        !result ||
        typeof result.eligible !== "boolean" ||
        result.checksComplete !== true
    ) {
        throw new Error(
            "Không thể xác minh đầy đủ điều kiện xóa tài khoản.",
        );
    }

    return result;
};

/**
 * Xác nhận xóa tài khoản khách hàng.
 */
export const deleteCustomerAccount = async (
    token: string,
    password: string,
) => {
    const response = await apiClient.post(
        `${AUTH_BASE}/me/deletion`,
        {
            password,
            confirmation: "XOA",
        },
        {
            headers: authHeaders(token),
        },
    );

    return response.data;
};
