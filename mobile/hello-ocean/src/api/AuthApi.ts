import type {
    UserRole,
} from "../constants/roles";
import apiClient from "./apiClient";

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
            `/api/users/internal/${authId}`,
            payload,
        );

    return response.data;
}
