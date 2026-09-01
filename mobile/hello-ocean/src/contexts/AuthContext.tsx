import React, {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    login as loginApi,
    type AuthUser,
    type LoginRequest,
} from "../api/AuthApi";
import apiClient from "../api/apiClient";
import {
    clearAuthSession,
    getAuthSession,
    saveAuthSession,
} from "../storage/authStorage";
import {
    createUserFromAuthResponse,
    isTokenExpired,
} from "../utils/auth";
import {
    getApiErrorMessage,
} from "../utils/error";

type AuthContextValue = {
    user: AuthUser | null;
    accessToken: string | null;

    isAuthenticated: boolean;
    isInitializing: boolean;
    isLoggingIn: boolean;

    login: (
        payload: LoginRequest,
    ) => Promise<void>;

    logout: () => Promise<void>;

    updateUser: (
        values: Partial<AuthUser>,
    ) => Promise<void>;
};

export const AuthContext =
    createContext<AuthContextValue | undefined>(
        undefined,
    );

type Props = {
    children: React.ReactNode;
};

function setAxiosToken(
    token: string | null,
) {
    if (token) {
        apiClient.defaults.headers.common.Authorization =
            `Bearer ${token}`;
        return;
    }

    delete apiClient.defaults.headers.common
        .Authorization;
}

export function AuthProvider({
    children,
}: Props) {
    const [user, setUser] =
        useState<AuthUser | null>(null);

    const [
        accessToken,
        setAccessToken,
    ] = useState<string | null>(null);

    const [
        isInitializing,
        setIsInitializing,
    ] = useState(true);

    const [
        isLoggingIn,
        setIsLoggingIn,
    ] = useState(false);

    useEffect(() => {
        const restoreSession = async () => {
            try {
                const session =
                    await getAuthSession();

                if (!session) {
                    return;
                }

                if (
                    isTokenExpired(
                        session.accessToken,
                    )
                ) {
                    await clearAuthSession();
                    setAxiosToken(null);
                    return;
                }

                setAxiosToken(
                    session.accessToken,
                );

                setAccessToken(
                    session.accessToken,
                );

                setUser(session.user);
            } catch (error) {
                console.error(
                    "Restore session error:",
                    error,
                );

                await clearAuthSession();
                setAxiosToken(null);
                setAccessToken(null);
                setUser(null);
            } finally {
                setIsInitializing(false);
            }
        };

        void restoreSession();
    }, []);

    const login = useCallback(
        async (
            payload: LoginRequest,
        ) => {
            setIsLoggingIn(true);

            try {
                console.log(
                    "AUTH LOGIN PAYLOAD:",
                    {
                        email: payload.email,
                        latitude:
                            payload.latitude,
                        longitude:
                            payload.longitude,
                    },
                );

                const response =
                    await loginApi(payload);

                const token =
                    response.accessToken ??
                    response.token;

                if (!token) {
                    throw new Error(
                        "Backend không trả về accessToken hoặc token.",
                    );
                }

                const nextUser =
                    createUserFromAuthResponse(
                        response,
                        token,
                    );

                await saveAuthSession({
                    accessToken: token,
                    refreshToken:
                        response.refreshToken,
                    user: nextUser,
                });

                setAxiosToken(token);
                setAccessToken(token);
                setUser(nextUser);
            } catch (error) {
                throw new Error(
                    getApiErrorMessage(error),
                );
            } finally {
                setIsLoggingIn(false);
            }
        },
        [],
    );

    const logout =
        useCallback(async () => {
            try {
                await clearAuthSession();
            } finally {
                setAxiosToken(null);
                setAccessToken(null);
                setUser(null);
            }
        }, []);

    const updateUser = useCallback(
        async (
            values: Partial<AuthUser>,
        ) => {
            if (!user || !accessToken) {
                return;
            }

            const nextUser: AuthUser = {
                ...user,
                ...values,
            };

            const currentSession =
                await getAuthSession();

            await saveAuthSession({
                accessToken,
                refreshToken:
                    currentSession?.refreshToken,
                user: nextUser,
            });

            setUser(nextUser);
        },
        [accessToken, user],
    );

    const value =
        useMemo<AuthContextValue>(
            () => ({
                user,
                accessToken,

                isAuthenticated:
                    Boolean(
                        user &&
                        accessToken,
                    ),

                isInitializing,
                isLoggingIn,

                login,
                logout,
                updateUser,
            }),
            [
                user,
                accessToken,
                isInitializing,
                isLoggingIn,
                login,
                logout,
                updateUser,
            ],
        );

    return (
        <AuthContext.Provider
            value={value}
        >
            {children}
        </AuthContext.Provider>
    );
}
