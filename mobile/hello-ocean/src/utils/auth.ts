import type {
    AuthResponse,
    AuthUser,
} from "../api/AuthApi";
import {
    normalizeRole,
} from "../constants/roles";

type JwtPayload = {
    sub?: string;
    authId?: number | string;
    id?: number | string;
    email?: string;
    fullName?: string;
    name?: string;
    role?: string;
    authorities?: string[];
    exp?: number;
};

function decodeBase64Url(
    value: string,
): string | null {
    try {
        const normalized = value
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const padded =
            normalized +
            "=".repeat(
                (4 -
                    (normalized.length % 4)) %
                4,
            );

        if (
            typeof globalThis.atob !==
            "function"
        ) {
            return null;
        }

        return globalThis.atob(padded);
    } catch {
        return null;
    }
}

export function decodeJwt(
    token: string,
): JwtPayload | null {
    try {
        const parts = token.split(".");

        if (parts.length !== 3) {
            return null;
        }

        const decoded =
            decodeBase64Url(parts[1]);

        if (!decoded) {
            return null;
        }

        return JSON.parse(
            decodeURIComponent(
                Array.from(decoded)
                    .map((character) => {
                        return `%${character
                            .charCodeAt(0)
                            .toString(16)
                            .padStart(2, "0")}`;
                    })
                    .join(""),
            ),
        ) as JwtPayload;
    } catch {
        return null;
    }
}

export function isTokenExpired(
    token: string,
) {
    const payload = decodeJwt(token);

    if (!payload?.exp) {
        return false;
    }

    return payload.exp * 1000 <= Date.now();
}

export function createUserFromAuthResponse(
    response: AuthResponse,
    token: string,
): AuthUser {
    const payload = decodeJwt(token);

    const rawRole =
        response.user?.role ??
        response.role ??
        payload?.role ??
        payload?.authorities?.[0];

    const rawAuthId =
        response.user?.authId ??
        response.user?.id ??
        response.authId ??
        response.id ??
        payload?.authId ??
        payload?.id;

    const numericAuthId =
        rawAuthId != null
            ? Number(rawAuthId)
            : undefined;

    return {
        authId: Number.isFinite(numericAuthId)
            ? numericAuthId
            : undefined,

        id: Number.isFinite(numericAuthId)
            ? numericAuthId
            : undefined,

        email:
            response.user?.email ??
            response.email ??
            payload?.email ??
            payload?.sub,

        fullName:
            response.user?.fullName ??
            response.fullName ??
            payload?.fullName ??
            payload?.name,

        phone:
            response.user?.phone?.trim() ||
            response.phone?.trim() ||
            "",

        avatarUrl:
            response.user?.avatarUrl ||
            response.avatarUrl ||
            null,

        role: normalizeRole(rawRole),
    };
}
