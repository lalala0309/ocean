import * as SecureStore from "expo-secure-store";

import type {
    AuthUser,
} from "../api/AuthApi";
import {
    AUTH_STORAGE_KEYS,
} from "../constants/auth";

export type StoredSession = {
    accessToken: string;
    refreshToken?: string | null;
    user: AuthUser;
};

export async function saveAuthSession(
    session: StoredSession,
) {
    await Promise.all([
        SecureStore.setItemAsync(
            AUTH_STORAGE_KEYS.ACCESS_TOKEN,
            session.accessToken,
        ),

        SecureStore.setItemAsync(
            AUTH_STORAGE_KEYS.USER,
            JSON.stringify(session.user),
        ),

        session.refreshToken
            ? SecureStore.setItemAsync(
                AUTH_STORAGE_KEYS.REFRESH_TOKEN,
                session.refreshToken,
            )
            : SecureStore.deleteItemAsync(
                AUTH_STORAGE_KEYS.REFRESH_TOKEN,
            ),
    ]);
}

export async function getAuthSession():
    Promise<StoredSession | null> {
    const [
        accessToken,
        refreshToken,
        rawUser,
    ] = await Promise.all([
        SecureStore.getItemAsync(
            AUTH_STORAGE_KEYS.ACCESS_TOKEN,
        ),

        SecureStore.getItemAsync(
            AUTH_STORAGE_KEYS.REFRESH_TOKEN,
        ),

        SecureStore.getItemAsync(
            AUTH_STORAGE_KEYS.USER,
        ),
    ]);

    if (!accessToken || !rawUser) {
        return null;
    }

    try {
        const user =
            JSON.parse(rawUser) as AuthUser;

        return {
            accessToken,
            refreshToken,
            user,
        };
    } catch {
        await clearAuthSession();
        return null;
    }
}

export async function clearAuthSession() {
    await Promise.all([
        SecureStore.deleteItemAsync(
            AUTH_STORAGE_KEYS.ACCESS_TOKEN,
        ),

        SecureStore.deleteItemAsync(
            AUTH_STORAGE_KEYS.REFRESH_TOKEN,
        ),

        SecureStore.deleteItemAsync(
            AUTH_STORAGE_KEYS.USER,
        ),
    ]);
}
