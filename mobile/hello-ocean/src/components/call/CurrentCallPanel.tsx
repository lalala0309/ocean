import {
    apiDate,
} from "../../utils/dateTime";

import {
    Mic,
    MicOff,
    Phone,
    PhoneOff,
    UserRound,
    Volume2,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useAuth,
} from "../../hooks/useAuth";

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

export default function CurrentCallPanel({
    outgoingCall,
    activeCall,

    remoteUser,
    remoteUserLoading,

    cancelCall,
    endCall,
    toggleMute,
    playRemoteAudio,

    callError,
    callActionLoading,
    isMuted,
    connectionState,
    audioBlocked,
}: any) {
    const {
        user,
    } = useAuth();

    const call =
        activeCall ||
        outgoingCall;

    const callStatus =
        String(
            call?.status ||
                (
                    activeCall
                        ? "ACCEPTED"
                        : outgoingCall
                          ? "RINGING"
                          : ""
                ),
        ).toUpperCase();

    const isRinging =
        callStatus ===
        "RINGING";

    const isAccepted =
        callStatus ===
        "ACCEPTED";

    const [
        duration,
        setDuration,
    ] =
        useState(0);

    const [
        ringRemaining,
        setRingRemaining,
    ] =
        useState(30);

    const [
        ending,
        setEnding,
    ] =
        useState(false);

    useEffect(() => {
        if (
            !activeCall
                ?.acceptedAt
        ) {
            setDuration(
                0,
            );

            return;
        }

        const updateDuration =
            () => {
                const acceptedAt =
                    apiDate(
                        activeCall.acceptedAt,
                    ).getTime();

                const seconds =
                    Math.floor(
                        (
                            Date.now() -
                            acceptedAt
                        ) /
                            1000,
                    );

                setDuration(
                    Math.max(
                        seconds,
                        0,
                    ),
                );
            };

        updateDuration();

        const intervalId =
            setInterval(
                updateDuration,
                1000,
            );

        return () =>
            clearInterval(
                intervalId,
            );
    }, [
        activeCall
            ?.acceptedAt,
    ]);

    useEffect(() => {
        if (
            !outgoingCall
                ?.ringExpiresAt
        ) {
            setRingRemaining(
                30,
            );

            return;
        }

        const updateRemaining =
            () => {
                const expiresAt =
                    apiDate(
                        outgoingCall.ringExpiresAt,
                    ).getTime();

                const remaining =
                    Math.ceil(
                        (
                            expiresAt -
                            Date.now()
                        ) /
                            1000,
                    );

                setRingRemaining(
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

        return () =>
            clearInterval(
                intervalId,
            );
    }, [
        outgoingCall
            ?.ringExpiresAt,
    ]);

    const remoteUserId =
        useMemo(
            () => {
                if (
                    !call
                ) {
                    return null;
                }

                const currentUserId =
                    Number(
                        user
                            ?.authId,
                    );

                return Number(
                    call.callerId,
                ) ===
                    currentUserId
                    ? call.receiverId
                    : call.callerId;
            },
            [
                call,
                user
                    ?.authId,
            ],
        );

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
                    remoteUserId
                        ? `Người dùng #${remoteUserId}`
                        : "Người dùng"
                ),
            [
                remoteUser,
                remoteUserId,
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
        !call
    ) {
        return null;
    }

    const minutes =
        String(
            Math.floor(
                duration /
                    60,
            ),
        ).padStart(
            2,
            "0",
        );

    const seconds =
        String(
            duration %
                60,
        ).padStart(
            2,
            "0",
        );

    const connectionText =
        ({
            IDLE:
                "Đang thiết lập âm thanh",

            PREPARING:
                "Đang chuẩn bị microphone",

            CONNECTING:
                "Đang kết nối âm thanh",

            NEW:
                "Đang kết nối âm thanh",

            CHECKING:
                "Đang kiểm tra kết nối",

            CONNECTED:
                "Âm thanh đã kết nối",

            DISCONNECTED:
                "Âm thanh bị gián đoạn",

            FAILED:
                "Kết nối âm thanh thất bại",

            CLOSED:
                "Kết nối âm thanh đã đóng",
        } as Record<
            string,
            string
        >)[
            connectionState
        ] ||
        "Đang thiết lập âm thanh";

    const handleEnd =
        async () => {
            if (
                ending ||
                callActionLoading
            ) {
                return;
            }

            if (
                !call
                    ?.callSessionId
            ) {
                console.error(
                    "[CALL PANEL] Thiếu callSessionId:",
                    call,
                );

                return;
            }

            try {
                setEnding(
                    true,
                );

                if (
                    isRinging
                ) {
                    await Promise.resolve(
                        cancelCall(),
                    );

                    return;
                }

                if (
                    isAccepted
                ) {
                    await Promise.resolve(
                        endCall(),
                    );

                    return;
                }

                throw new Error(
                    `Không thể tắt cuộc gọi ở trạng thái ${
                        callStatus ||
                        "không xác định"
                    }`,
                );
            } catch (
                error
            ) {
                console.error(
                    "[CALL PANEL] Tắt cuộc gọi thất bại:",
                    error,
                );
            } finally {
                setEnding(
                    false,
                );
            }
        };

    return (
        <View
            pointerEvents="box-none"
            className="absolute bottom-24 left-4 right-4 z-50"
        >
            <View className="rounded-[26px] border border-[#A2B7CA] bg-[#CBD9E6] p-4 shadow-2xl">
                <View className="flex-row items-center">
                    {avatarUrl ? (
                        <Image
                            source={{
                                uri:
                                    avatarUrl,
                            }}
                            className="h-12 w-12 rounded-full border-2 border-[#2C3E46]"
                            resizeMode="cover"
                        />
                    ) : (
                        <View className="h-12 w-12 items-center justify-center rounded-full bg-[#2C3E46]">
                            {initials ? (
                                <Text className="text-sm font-black text-white">
                                    {
                                        initials
                                    }
                                </Text>
                            ) : (
                                <UserRound
                                    size={21}
                                    color="#FFFFFF"
                                />
                            )}
                        </View>
                    )}

                    <View className="ml-3 flex-1">
                        <Text
                            numberOfLines={
                                1
                            }
                            className="text-sm font-black text-[#1A252C]"
                        >
                            {remoteUserLoading
                                ? "Đang tải thông tin..."
                                : displayName}
                        </Text>

                        <Text className="mt-0.5 text-[10px] text-[#2C3E46]">
                            Đơn #
                            {
                                call.bookingId
                            }
                        </Text>
                    </View>

                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#2C3E46]">
                        <Phone
                            size={17}
                            color="#FFFFFF"
                        />
                    </View>
                </View>

                {activeCall ? (
                    <>
                        <Text className="mt-5 text-center text-2xl font-black text-[#1A252C]">
                            {minutes}:
                            {seconds}
                        </Text>

                        <Text className="mt-1 text-center text-[10px] text-[#2C3E46]">
                            {
                                connectionText
                            }
                        </Text>
                    </>
                ) : (
                    <>
                        <Text className="mt-5 text-center text-sm font-black text-[#1A252C]">
                            Đang gọi...
                        </Text>

                        <Text className="mt-1 text-center text-xs text-[#2C3E46]">
                            Còn{" "}
                            {
                                ringRemaining
                            }{" "}
                            giây
                        </Text>
                    </>
                )}

                {!!callError && (
                    <View className="mt-3 rounded-xl bg-red-500/15 px-3 py-2">
                        <Text className="text-center text-[10px] font-semibold text-red-800">
                            {
                                callError
                            }
                        </Text>
                    </View>
                )}

                {audioBlocked &&
                    activeCall && (
                    <Pressable
                        onPress={
                            playRemoteAudio
                        }
                        className="mt-4 h-11 flex-row items-center justify-center rounded-xl bg-[#2C3E46]"
                    >
                        <Volume2
                            size={17}
                            color="#FFFFFF"
                        />

                        <Text className="ml-2 text-xs font-bold text-white">
                            Bật âm thanh
                        </Text>
                    </Pressable>
                )}

                {activeCall && (
                    <View className="mt-4 flex-row">
                        <Pressable
                            onPress={
                                toggleMute
                            }
                            disabled={
                                ending ||
                                callActionLoading
                            }
                            className={`mr-2 h-11 flex-1 flex-row items-center justify-center rounded-xl ${
                                isMuted
                                    ? "bg-amber-600"
                                    : "bg-[#2C3E46]"
                            }`}
                        >
                            {isMuted ? (
                                <MicOff
                                    size={17}
                                    color="#FFFFFF"
                                />
                            ) : (
                                <Mic
                                    size={17}
                                    color="#FFFFFF"
                                />
                            )}

                            <Text className="ml-2 text-xs font-bold text-white">
                                {isMuted
                                    ? "Bật mic"
                                    : "Tắt mic"}
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() =>
                                void handleEnd()
                            }
                            disabled={
                                ending ||
                                callActionLoading
                            }
                            className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-red-600"
                        >
                            {ending ||
                            callActionLoading ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />
                            ) : (
                                <PhoneOff
                                    size={17}
                                    color="#FFFFFF"
                                />
                            )}

                            <Text className="ml-2 text-xs font-bold text-white">
                                {ending ||
                                callActionLoading
                                    ? "Đang kết thúc..."
                                    : "Kết thúc"}
                            </Text>
                        </Pressable>
                    </View>
                )}

                {outgoingCall &&
                    !activeCall && (
                    <Pressable
                        onPress={() =>
                            void handleEnd()
                        }
                        disabled={
                            ending ||
                            callActionLoading
                        }
                        className="mt-4 h-11 flex-row items-center justify-center rounded-xl bg-red-600"
                    >
                        {ending ||
                        callActionLoading ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <PhoneOff
                                size={17}
                                color="#FFFFFF"
                            />
                        )}

                        <Text className="ml-2 text-xs font-bold text-white">
                            {ending ||
                            callActionLoading
                                ? "Đang hủy..."
                                : "Hủy cuộc gọi"}
                        </Text>
                    </Pressable>
                )}
            </View>
        </View>
    );
}
