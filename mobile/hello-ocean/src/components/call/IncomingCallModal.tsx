import {
    apiDate,
} from "../../utils/dateTime";

import {
    Phone,
    PhoneOff,
    UserRound,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

import { API_BASE_URL } from "../../api/apiClient";

const resolveAvatarUrl = (
    avatarUrl?: string | null,
) => {
    if (
        !avatarUrl
    ) {
        return null;
    }

    if (
        avatarUrl.startsWith(
            "http://",
        ) ||
        avatarUrl.startsWith(
            "https://",
        ) ||
        avatarUrl.startsWith(
            "file:",
        )
    ) {
        return avatarUrl;
    }

    const normalizedPath =
        avatarUrl.startsWith(
            "/",
        )
            ? avatarUrl
            : `/${avatarUrl}`;

    return `${API_BASE_URL}${normalizedPath}`;
};

export default function IncomingCallModal({
    incomingCall,
    remoteUser,
    remoteUserLoading,
    acceptCall,
    rejectCall,
    callError,
    connectionState,
}: any) {
    const [
        accepting,
        setAccepting,
    ] =
        useState(false);

    const [
        rejecting,
        setRejecting,
    ] =
        useState(false);

    const [
        remainingSeconds,
        setRemainingSeconds,
    ] =
        useState(30);

    useEffect(() => {
        if (
            !incomingCall
                ?.ringExpiresAt
        ) {
            setRemainingSeconds(
                30,
            );

            return;
        }

        const updateRemaining =
            () => {
                const expiresAt =
                    apiDate(
                        incomingCall
                            .ringExpiresAt,
                    ).getTime();

                const remaining =
                    Math.ceil(
                        (
                            expiresAt -
                            Date.now()
                        ) /
                            1000,
                    );

                setRemainingSeconds(
                    Math.max(
                        remaining,
                        0,
                    ),
                );
            };

        updateRemaining();

        const intervalId =
            setInterval(
                updateRemaining,
                1000,
            );

        return () => {
            clearInterval(
                intervalId,
            );
        };
    }, [
        incomingCall,
    ]);

    const displayName: string =
        useMemo(
            () =>
                remoteUser
                    ?.fullName ||
                remoteUser
                    ?.name ||
                remoteUser
                    ?.displayName ||
                (
                    incomingCall
                        ?.callerId
                        ? `Người dùng #${incomingCall.callerId}`
                        : "Người gọi"
                ),
            [
                remoteUser,
                incomingCall,
            ],
        );

    const initials =
        useMemo(
            () =>
                displayName
                    .trim()
                    .split(
                        /\s+/,
                    )
                    .filter(
                        Boolean,
                    )
                    .slice(
                        -2,
                    )
                    .map(
                        (
                            part: string,
                        ) =>
                            part
                                .charAt(
                                    0,
                                )
                                .toUpperCase(),
                    )
                    .join(
                        "",
                    ),
            [
                displayName,
            ],
        );

    const avatarUrl =
        resolveAvatarUrl(
            remoteUser
                ?.avatarUrl,
        );

    if (
        !incomingCall
    ) {
        return null;
    }

    const handleAccept =
        async () => {
            if (
                accepting ||
                rejecting
            ) {
                return;
            }

            try {
                setAccepting(
                    true,
                );

                await acceptCall();
            } finally {
                setAccepting(
                    false,
                );
            }
        };

    const handleReject =
        async () => {
            if (
                accepting ||
                rejecting
            ) {
                return;
            }

            try {
                setRejecting(
                    true,
                );

                await rejectCall();
            } finally {
                setRejecting(
                    false,
                );
            }
        };

    return (
        <Modal
            visible
            transparent
            animationType="fade"
            statusBarTranslucent
        >
            <View className="flex-1 items-center justify-center bg-black/60 px-6">
                <View className="w-full max-w-[360px] rounded-[28px] bg-white px-5 py-6">
                    {avatarUrl ? (
                        <Image
                            source={{
                                uri:
                                    avatarUrl,
                            }}
                            className="mx-auto h-24 w-24 rounded-full border-4 border-emerald-100"
                            resizeMode="cover"
                        />
                    ) : (
                        <View className="mx-auto h-24 w-24 items-center justify-center rounded-full border-4 border-emerald-100 bg-emerald-50">
                            {initials ? (
                                <Text className="text-2xl font-black text-emerald-700">
                                    {initials}
                                </Text>
                            ) : (
                                <UserRound
                                    size={34}
                                    color="#047857"
                                />
                            )}
                        </View>
                    )}

                    <Text className="mt-4 text-center text-[10px] font-black uppercase tracking-widest text-emerald-600">
                        Cuộc gọi đến
                    </Text>

                    <Text
                        numberOfLines={
                            1
                        }
                        className="mt-1 text-center text-xl font-black text-[#172033]"
                    >
                        {remoteUserLoading
                            ? "Đang tải thông tin..."
                            : displayName}
                    </Text>

                    <Text className="mt-1 text-center text-xs text-[#64748B]">
                        Đơn #
                        {
                            incomingCall.bookingId
                        }
                    </Text>

                    <Text className="mt-2 text-center text-[10px] text-slate-400">
                        Còn{" "}
                        {remainingSeconds}{" "}
                        giây
                    </Text>

                    {connectionState ===
                        "PREPARING" && (
                        <View className="mt-3 flex-row items-center justify-center rounded-xl bg-blue-50 px-3 py-2">
                            <ActivityIndicator
                                size="small"
                                color="#2563EB"
                            />

                            <Text className="ml-2 text-[10px] font-semibold text-blue-600">
                                Đang chuẩn bị microphone...
                            </Text>
                        </View>
                    )}

                    {!!callError && (
                        <View className="mt-3 rounded-xl bg-red-50 px-3 py-2">
                            <Text className="text-center text-[10px] text-red-600">
                                {
                                    callError
                                }
                            </Text>
                        </View>
                    )}

                    <View className="mt-7 flex-row justify-center">
                        <View className="mr-12 items-center">
                            <Pressable
                                onPress={() =>
                                    void handleReject()
                                }
                                disabled={
                                    accepting ||
                                    rejecting
                                }
                                className="h-16 w-16 items-center justify-center rounded-full bg-red-600"
                            >
                                {rejecting ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <PhoneOff
                                        size={25}
                                        color="#FFFFFF"
                                    />
                                )}
                            </Pressable>

                            <Text className="mt-2 text-xs font-semibold text-slate-500">
                                {rejecting
                                    ? "Đang từ chối"
                                    : "Từ chối"}
                            </Text>
                        </View>

                        <View className="items-center">
                            <Pressable
                                onPress={() =>
                                    void handleAccept()
                                }
                                disabled={
                                    accepting ||
                                    rejecting
                                }
                                className="h-16 w-16 items-center justify-center rounded-full bg-emerald-600"
                            >
                                {accepting ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Phone
                                        size={25}
                                        color="#FFFFFF"
                                    />
                                )}
                            </Pressable>

                            <Text className="mt-2 text-xs font-semibold text-slate-500">
                                {accepting
                                    ? "Đang nhận"
                                    : "Nhận"}
                            </Text>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
