import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import { useIsFocused } from "@react-navigation/native";

import {
    Clock3,
    Phone,
    PhoneCall,
    PhoneIncoming,
    PhoneMissed,
    PhoneOff,
    RefreshCcw,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    AppState,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    getBookingCallHistory,
} from "../../api/CallApi";

import {
    useAuth,
} from "../../hooks/useAuth";

const REFRESH_INTERVAL_MS =
    3000;

type CallItem = {
    callSessionId?:
        number;

    bookingId?:
        number;

    callerId?:
        number;

    receiverId?:
        number;

    status?:
        string;

    startedAt?:
        string;

    createdAt?:
        string;

    durationSeconds?:
        number;
};

type Props = {
    bookingId:
        number;

    className?:
        string;
};

const normalizeId = (
    value: any,
) => {
    const numberValue =
        Number(
            value,
        );

    return Number.isFinite(
        numberValue,
    )
        ? numberValue
        : null;
};

const formatDateTime = (
    value?: string,
) => {
    if (
        !value
    ) {
        return "—";
    }

    const date =
        apiDate(
            value,
        );

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "—";
    }

    return date.toLocaleString(
        "vi-VN",
        { timeZone: DISPLAY_TIME_ZONE, 
            day:
                "2-digit",

            month:
                "2-digit",

            year:
                "numeric",

            hour:
                "2-digit",

            minute:
                "2-digit",
        },
    );
};

const formatDuration = (
    value?: number,
) => {
    const totalSeconds =
        Math.floor(Math.max(
            0,
            Number(
                value,
            ) ||
                0,
        ));

    const hours =
        Math.floor(
            totalSeconds /
                3600,
        );

    const minutes =
        Math.floor(
            (
                totalSeconds %
                3600
            ) /
                60,
        );

    const seconds =
        totalSeconds %
        60;

    if (
        hours >
        0
    ) {
        return `${hours} giờ ${minutes} phút ${seconds} giây`;
    }

    if (
        minutes >
        0
    ) {
        return `${minutes} phút ${seconds} giây`;
    }

    return `${seconds} giây`;
};

const sortNewestFirst = (
    data: any,
): CallItem[] => {
    if (
        !Array.isArray(
            data,
        )
    ) {
        return [];
    }

    return [
        ...data,
    ].sort(
        (
            first,
            second,
        ) => {
            const firstTime =
                apiDate(
                    first
                        ?.startedAt ||
                        first
                            ?.createdAt ||
                        0,
                ).getTime();

            const secondTime =
                apiDate(
                    second
                        ?.startedAt ||
                        second
                            ?.createdAt ||
                        0,
                ).getTime();

            return (
                secondTime -
                firstTime
            );
        },
    );
};

const getStatusInfo = (
    status?: string,
) => {
    switch (
        String(
            status ??
                "",
        ).toUpperCase()
    ) {
        case "RINGING":
            return {
                label:
                    "Đang đổ chuông",

                Icon:
                    PhoneCall,

                bg:
                    "#EFF6FF",

                color:
                    "#2563EB",
            };

        case "ACCEPTED":
            return {
                label:
                    "Đang gọi",

                Icon:
                    PhoneCall,

                bg:
                    "#ECFDF5",

                color:
                    "#059669",
            };

        case "COMPLETED":
        case "ENDED":
            return {
                label:
                    "Đã kết thúc",

                Icon:
                    Phone,

                bg:
                    "#F1F5F9",

                color:
                    "#475569",
            };

        case "MISSED":
            return {
                label:
                    "Cuộc gọi nhỡ",

                Icon:
                    PhoneMissed,

                bg:
                    "#FFF1F2",

                color:
                    "#E11D48",
            };

        case "REJECTED":
            return {
                label:
                    "Đã từ chối",

                Icon:
                    PhoneOff,

                bg:
                    "#FFF7ED",

                color:
                    "#EA580C",
            };

        case "CANCELLED":
            return {
                label:
                    "Đã hủy",

                Icon:
                    PhoneOff,

                bg:
                    "#F8FAFC",

                color:
                    "#64748B",
            };

        default:
            return {
                label:
                    status ||
                    "Không xác định",

                Icon:
                    Phone,

                bg:
                    "#F8FAFC",

                color:
                    "#64748B",
            };
    }
};

export default function BookingCallHistory({
    bookingId,
    className = "",
}: Props) {
    const {
        user,
        accessToken,
    } = useAuth();
    const focused = useIsFocused();
    const requestKey = `${bookingId}:${user?.authId}:${accessToken ?? ""}:${focused}`;
    const scopeRef = useRef(requestKey);
    scopeRef.current = requestKey;
    const generationRef = useRef(0);

    const [
        calls,
        setCalls,
    ] =
        useState<
            CallItem[]
        >([]);

    const [
        loading,
        setLoading,
    ] =
        useState(false);

    const [
        refreshing,
        setRefreshing,
    ] =
        useState(false);

    const [
        error,
        setError,
    ] =
        useState("");

    const requestRunningRef =
        useRef(false);

    const currentUserId =
        normalizeId(
            user
                ?.authId,
        );

    const loadHistory =
        useCallback(
            async (
                options: {
                    showLoading?: boolean;
                    showRefreshing?: boolean;
                } = {},
            ) => {
                const {
                    showLoading = false,
                    showRefreshing = false,
                } =
                    options;

                if (!focused || !accessToken || AppState.currentState !== "active") return;

                const generation = generationRef.current;
                const isCurrent = () => generationRef.current === generation && scopeRef.current === requestKey;

                if (
                    !bookingId
                ) {
                    setCalls(
                        [],
                    );

                    setError(
                        "",
                    );

                    return;
                }

                if (
                    requestRunningRef.current
                ) {
                    return;
                }

                try {
                    requestRunningRef.current =
                        true;

                    if (
                        showLoading
                    ) {
                        setLoading(
                            true,
                        );
                    }

                    if (
                        showRefreshing
                    ) {
                        setRefreshing(
                            true,
                        );
                    }

                    const data =
                        await getBookingCallHistory(
                            bookingId,
                        );

                    if (!isCurrent()) return;

                    setCalls(
                        sortNewestFirst(
                            data,
                        ),
                    );

                    setError(
                        "",
                    );
                } catch (
                    requestError:
                        any
                ) {
                    if (!isCurrent()) return;

                    setError(
                        requestError?.response?.data?.message ||
                        requestError?.response?.data?.error ||
                        "Không thể tải lịch sử cuộc gọi.",
                    );
                } finally {
                    if (isCurrent()) {
                        requestRunningRef.current = false;
                        if (showLoading) setLoading(false);
                        if (showRefreshing) setRefreshing(false);
                    }
                }
            },
            [
                bookingId,
                focused,
                accessToken,
                requestKey,
            ],
        );

    useEffect(() => {
        generationRef.current += 1;
        requestRunningRef.current = false;
        setLoading(false);
        setRefreshing(false);
        setCalls([]);
        setError("");
        if (!focused || !accessToken) return;
        void loadHistory(
            {
                showLoading:
                    true,
            },
        );
        return () => {
            generationRef.current += 1;
            requestRunningRef.current = false;
        };
    }, [
        loadHistory,
        focused,
        accessToken,
    ]);

    useEffect(() => {
        if (!bookingId || !focused || !accessToken) {
            return;
        }

        const intervalId =
            setInterval(
                () => {
                    if (
                        AppState.currentState ===
                        "active"
                    ) {
                        void loadHistory();
                    }
                },
                REFRESH_INTERVAL_MS,
            );

        return () => {
            clearInterval(
                intervalId,
            );
        };
    }, [
        bookingId,
        focused,
        accessToken,
        loadHistory,
    ]);

    useEffect(() => {
        if (!bookingId || !focused || !accessToken) {
            return;
        }

        const subscription =
            AppState.addEventListener(
                "change",
                (
                    state,
                ) => {
                    if (
                        state ===
                        "active"
                    ) {
                        void loadHistory();
                    }
                },
            );

        return () => {
            subscription.remove();
        };
    }, [
        bookingId,
        focused,
        accessToken,
        loadHistory,
    ]);

    const getDirection = (
        call: CallItem,
    ) => {
        const callerId =
            normalizeId(
                call.callerId,
            );

        const receiverId =
            normalizeId(
                call.receiverId,
            );

        if (
            currentUserId !==
                null &&
            callerId ===
                currentUserId
        ) {
            return {
                label:
                    "Cuộc gọi đi",

                Icon:
                    PhoneCall,
            };
        }

        if (
            currentUserId !==
                null &&
            receiverId ===
                currentUserId
        ) {
            return {
                label:
                    "Cuộc gọi đến",

                Icon:
                    PhoneIncoming,
            };
        }

        return {
            label:
                "Cuộc gọi",

            Icon:
                Phone,
        };
    };

    return (
        <View
            className={`overflow-hidden rounded-2xl border border-[#CBD9E6] bg-white ${className}`}
        >
            <View className="h-14 flex-row items-center border-b border-[#CBD9E6] bg-[#F5EFEB] px-4">
                <View className="h-8 w-8 items-center justify-center rounded-xl bg-[#CBD9E6]/60">
                    <Phone
                        size={15}
                        color="#2F416D"
                    />
                </View>

                <View className="ml-2 flex-1">
                    <Text className="text-[11px] font-black uppercase text-[#2F416D]">
                        Lịch sử cuộc gọi
                    </Text>

                    <Text className="mt-0.5 text-[9px] text-[#587C8D]">
                        Đơn #{bookingId} •{" "}
                        {calls.length} cuộc gọi
                    </Text>
                </View>

                <Pressable
                    onPress={() =>
                        void loadHistory(
                            {
                                showRefreshing:
                                    true,
                            },
                        )
                    }
                    disabled={
                        loading ||
                        refreshing
                    }
                    className="h-9 flex-row items-center rounded-xl border border-[#CBD9E6] bg-white px-3"
                >
                    {refreshing ? (
                        <ActivityIndicator
                            size="small"
                            color="#2F416D"
                        />
                    ) : (
                        <RefreshCcw
                            size={12}
                            color="#2F416D"
                        />
                    )}

                    <Text className="ml-1 text-[9px] font-bold text-[#2F416D]">
                        Làm mới
                    </Text>
                </Pressable>
            </View>

            {loading ? (
                <View className="min-h-[140px] items-center justify-center">
                    <ActivityIndicator
                        size="small"
                        color="#2F416D"
                    />

                    <Text className="mt-2 text-[10px] text-slate-500">
                        Đang tải...
                    </Text>
                </View>
            ) : error &&
              calls.length ===
                  0 ? (
                <View className="m-3 rounded-xl border border-red-200 bg-red-50 p-3">
                    <Text className="text-[10px] text-red-600">
                        {error}
                    </Text>
                </View>
            ) : calls.length ===
              0 ? (
                <View className="min-h-[140px] items-center justify-center">
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                        <Phone
                            size={17}
                            color="#94A3B8"
                        />
                    </View>

                    <Text className="mt-2 text-xs font-bold text-slate-600">
                        Chưa có cuộc gọi
                    </Text>
                </View>
            ) : (
                <ScrollView
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={
                        false
                    }
                    className="max-h-[250px]"
                    contentContainerStyle={{
                        padding:
                            10,
                    }}
                >
                    {calls.map(
                        (
                            call,
                            index,
                        ) => {
                            const status =
                                getStatusInfo(
                                    call.status,
                                );

                            const direction =
                                getDirection(
                                    call,
                                );

                            const DirectionIcon =
                                direction.Icon;

                            const StatusIcon =
                                status.Icon;

                            return (
                                <View
                                    key={
                                        call.callSessionId ??
                                        `${bookingId}-${index}`
                                    }
                                    className="mb-2 rounded-xl border border-slate-200 bg-white p-3"
                                >
                                    <View className="flex-row items-start">
                                        <View className="h-8 w-8 items-center justify-center rounded-full bg-slate-100">
                                            <DirectionIcon
                                                size={13}
                                                color="#2F416D"
                                            />
                                        </View>

                                        <View className="ml-2 flex-1">
                                            <View className="flex-row flex-wrap items-center">
                                                <Text className="mr-2 text-[11px] font-black text-[#2F416D]">
                                                    {
                                                        direction.label
                                                    }
                                                </Text>

                                                <View
                                                    style={{
                                                        backgroundColor:
                                                            status.bg,
                                                    }}
                                                    className="flex-row items-center rounded-full px-2 py-1"
                                                >
                                                    <StatusIcon
                                                        size={9}
                                                        color={
                                                            status.color
                                                        }
                                                    />

                                                    <Text
                                                        style={{
                                                            color:
                                                                status.color,
                                                        }}
                                                        className="ml-1 text-[8px] font-bold"
                                                    >
                                                        {
                                                            status.label
                                                        }
                                                    </Text>
                                                </View>
                                            </View>

                                            <View className="mt-2 flex-row flex-wrap items-center">
                                                <Clock3
                                                    size={10}
                                                    color="#64748B"
                                                />

                                                <Text className="ml-1 text-[9px] text-slate-500">
                                                    {formatDateTime(
                                                        call.startedAt || call.createdAt,
                                                    )}
                                                </Text>
                                            </View>

                                            <Text className="mt-1 text-[9px] text-slate-500">
                                                Thời lượng:{" "}
                                                <Text className="font-bold text-[#2F416D]">
                                                    {formatDuration(
                                                        call.durationSeconds,
                                                    )}
                                                </Text>
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            );
                        },
                    )}
                </ScrollView>
            )}
        </View>
    );
}