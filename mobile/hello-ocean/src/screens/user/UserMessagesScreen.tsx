import {
    Search,
} from "lucide-react-native";

import {
    DeviceEventEmitter,
    FlatList,
    Pressable,
    RefreshControl,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    getMyChatRooms,
    markRoomAsRead,
} from "../../api/ChatApi";

import ChatAvatar from "../../components/chat/ChatAvatar";

import UserNotificationModal from "../../components/notification/UserNotificationModal";

import UserScreenHeader from "../../components/user/header/UserScreenHeader";

import {
    useChatSocket,
} from "../../contexts/ChatSocketProvider";

import {
    CHAT_ROOM_UPDATE_EVENT,
} from "../../events/chatEvents";

import {
    useAuth,
} from "../../hooks/useAuth";

// =====================================================
// TYPES
// =====================================================

type FilterTab =
    | "all"
    | "unread"
    | "read";

// =====================================================
// HELPERS
// =====================================================

const isSameDay = (
    a: Date,
    b: Date,
) =>
    a.getFullYear() ===
        b.getFullYear() &&
    a.getMonth() ===
        b.getMonth() &&
    a.getDate() ===
        b.getDate();

const formatRoomTime = (
    value?: string | null,
) => {
    if (!value) {
        return "";
    }

    const date =
        new Date(
            value,
        );

    const now =
        new Date();

    if (
        isSameDay(
            date,
            now,
        )
    ) {
        return date.toLocaleTimeString(
            "vi-VN",
            {
                hour:
                    "2-digit",

                minute:
                    "2-digit",
            },
        );
    }

    return date.toLocaleDateString(
        "vi-VN",
        {
            day:
                "2-digit",

            month:
                "2-digit",
        },
    );
};

const getDisplayName = (
    room: any,
) => {
    if (
        room.roomType ===
        "BOOKING_STAFF_CUSTOMER"
    ) {
        return (
            room.bookingCode ||
            room.roomName ||
            `#SO${room.bookingId ?? ""}`
        );
    }

    return (
        room.providerName ||
        room.roomName ||
        room.shopName ||
        room.targetDisplayName ||
        "Đoạn chat"
    );
};

// =====================================================
// SCREEN
// =====================================================

export default function UserMessagesScreen({
    navigation,
    route,
}: any) {
    const {
        user,
    } = useAuth();

    const {
        markReadRealtime,
    } =
        useChatSocket();

    const userId =
        Number(
            user?.authId,
        );

    // =================================================
    // STATE
    // =================================================

    const [
        rooms,
        setRooms,
    ] =
        useState<any[]>(
            [],
        );

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        refreshing,
        setRefreshing,
    ] =
        useState(false);

    const [
        search,
        setSearch,
    ] =
        useState("");

    const [
        filter,
        setFilter,
    ] =
        useState<FilterTab>(
            "all",
        );

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(false);

    const notificationSections:
        any[] =
        [];

    // =================================================
    // ROOM VALIDATION
    // =================================================

    const hasRealMessage =
        (
            room: any,
        ) => {
            const lastMessage =
                String(
                    room.lastMessage ||
                        "",
                ).trim();

            return Boolean(
                room.lastMessageAt &&
                    lastMessage &&
                    lastMessage !==
                        "Chưa có tin nhắn",
            );
        };

    // =================================================
    // OPEN ROOM
    // =================================================

    const openRoom =
        useCallback(
            async (
                room: any,
            ) => {
                setRooms(
                    (
                        current,
                    ) =>
                        current.map(
                            (
                                item,
                            ) =>
                                String(
                                    item.roomId,
                                ) ===
                                String(
                                    room.roomId,
                                )
                                    ? {
                                          ...item,

                                          unreadCount:
                                              0,
                                      }
                                    : item,
                        ),
                );

                try {
                    await markRoomAsRead(
                        Number(
                            room.roomId,
                        ),
                        userId,
                    );
                } catch {
                    // Không chặn việc mở chat.
                }

                markReadRealtime(
                    Number(
                        room.roomId,
                    ),
                );

                navigation.navigate(
                    "UserChatRoom",
                    {
                        roomId:
                            Number(
                                room.roomId,
                            ),

                        roomName:
                            room.roomName,

                        roomType:
                            room.roomType,

                        avatarUrl:
                            room.roomAvatar ||
                            room.providerAvatarUrl ||
                            room.targetAvatarUrl,

                        providerName:
                            room.providerName,

                        providerAvatarUrl:
                            room.providerAvatarUrl,

                        providerType:
                            room.providerType,

                        providerDescription:
                            room.providerDescription,

                        providerPhone:
                            room.providerPhone,

                        providerEmail:
                            room.providerEmail,

                        providerAddress:
                            room.providerAddress,

                        providerRatingAvg:
                            room.providerRatingAvg,

                        providerRatingCount:
                            room.providerRatingCount,

                        providerServiceCategoryName:
                            room.providerServiceCategoryName,

                        targetStatus:
                            room.targetStatus,

                        targetLastActiveAt:
                            room.targetLastActiveAt,

                        targetUserId:
                            room.targetUserId,

                        targetDisplayName:
                            room.targetDisplayName,

                        bookingChatClosed:
                            room.bookingChatClosed,

                        bookingId:
                            room.bookingId,

                        bookingCode:
                            room.bookingCode,

                        serviceName:
                            room.serviceName,

                        packageName:
                            room.packageName,
                    },
                );
            },
            [
                markReadRealtime,
                navigation,
                userId,
            ],
        );

    // =================================================
    // LOAD ROOMS
    // =================================================

    const loadRooms =
        useCallback(
            async (
                refresh =
                    false,
            ) => {
                if (
                    !userId
                ) {
                    return;
                }

                try {
                    if (
                        refresh
                    ) {
                        setRefreshing(
                            true,
                        );
                    } else {
                        setLoading(
                            true,
                        );
                    }

                    const res =
                        await getMyChatRooms(
                            userId,
                        );

                    const next =
                        Array.isArray(
                            res.data,
                        )
                            ? res.data
                            : [];

                    next.sort(
                        (
                            a: any,
                            b: any,
                        ) =>
                            new Date(
                                b.lastMessageAt ||
                                    0,
                            ).getTime() -
                            new Date(
                                a.lastMessageAt ||
                                    0,
                            ).getTime(),
                    );

                    setRooms(
                        next,
                    );

                    const openedRoomId =
                        route
                            ?.params
                            ?.openedRoomId;

                    if (
                        openedRoomId
                    ) {
                        const room =
                            next.find(
                                (
                                    item: any,
                                ) =>
                                    String(
                                        item.roomId,
                                    ) ===
                                    String(
                                        openedRoomId,
                                    ),
                            );

                        if (
                            room
                        ) {
                            await openRoom(
                                room,
                            );
                        }

                        navigation.setParams?.(
                            {
                                openedRoomId:
                                    undefined,
                            },
                        );
                    }
                } catch (
                    error
                ) {
                    console.error(
                        "LOAD CHAT ROOMS ERROR:",
                        error,
                    );
                } finally {
                    setLoading(
                        false,
                    );

                    setRefreshing(
                        false,
                    );
                }
            },
            [
                navigation,
                openRoom,
                route
                    ?.params
                    ?.openedRoomId,
                userId,
            ],
        );

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        void loadRooms();
    }, [
        loadRooms,
    ]);

    // =================================================
    // REALTIME
    // =================================================

    useEffect(() => {
        const sub =
            DeviceEventEmitter.addListener(
                CHAT_ROOM_UPDATE_EVENT,
                (
                    event,
                ) => {
                    setRooms(
                        (
                            current,
                        ) =>
                            current
                                .map(
                                    (
                                        room,
                                    ) => {
                                        if (
                                            String(
                                                room.roomId,
                                            ) !==
                                            String(
                                                event.roomId,
                                            )
                                        ) {
                                            return room;
                                        }

                                        const mine =
                                            String(
                                                event.senderId,
                                            ) ===
                                            String(
                                                userId,
                                            );

                                        return {
                                            ...room,

                                            lastMessage:
                                                event.lastMessage,

                                            lastMessageAt:
                                                event.lastMessageAt,

                                            lastSenderId:
                                                event.senderId,

                                            unreadCount:
                                                mine
                                                    ? 0
                                                    : (
                                                          room.unreadCount ||
                                                          0
                                                      ) +
                                                      1,
                                        };
                                    },
                                )
                                .sort(
                                    (
                                        a,
                                        b,
                                    ) =>
                                        new Date(
                                            b.lastMessageAt ||
                                                0,
                                        ).getTime() -
                                        new Date(
                                            a.lastMessageAt ||
                                                0,
                                        ).getTime(),
                                ),
                    );
                },
            );

        return () =>
            sub.remove();
    }, [
        userId,
    ]);

    // =================================================
    // FILTER ROOMS
    // =================================================

    const filteredRooms =
        useMemo(
            () =>
                rooms
                    .filter(
                        hasRealMessage,
                    )
                    .filter(
                        (
                            room,
                        ) =>
                            getDisplayName(
                                room,
                            )
                                .toLowerCase()
                                .includes(
                                    search
                                        .trim()
                                        .toLowerCase(),
                                ),
                    )
                    .filter(
                        (
                            room,
                        ) =>
                            filter ===
                                "all" ||
                            (
                                filter ===
                                "unread"
                                    ? Number(
                                          room.unreadCount ||
                                              0,
                                      ) >
                                      0
                                    : Number(
                                          room.unreadCount ||
                                              0,
                                      ) ===
                                      0
                            ),
                    ),
            [
                rooms,
                search,
                filter,
            ],
        );

    // =================================================
    // HEADER ACTIONS
    // =================================================

    const handleFavorite =
        () => {
            navigation
                .getParent()
                ?.navigate(
                    "UserFavorites",
                );
        };

    const handleNotification =
        () => {
            setNotificationVisible(
                true,
            );
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <SafeAreaView
            className="flex-1 bg-white"
            edges={[
                "top",
            ]}
        >
            {/* ================================= */}
            {/* COMMON HEADER */}
            {/* ================================= */}

            <UserScreenHeader
                title="Đoạn chat"
                showBack={false}
                onFavoritePress={() =>
                    navigation
                        .getParent()
                        ?.navigate(
                            "UserFavorites",
                        )
                }
                onNotificationPress={() =>
                    setNotificationVisible(
                        true,
                    )
                }
            />

            {/* ================================= */}
            {/* SEARCH + FILTER */}
            {/* ================================= */}

            <View className="border-b border-[#E2E8F0] bg-white px-4 pb-3 pt-2">
                {/* SEARCH */}

                <View className="h-10 flex-row items-center rounded-xl bg-[#F5F7FA] px-3">
                    <Search
                        size={
                            16
                        }
                        color="#64748B"
                    />

                    <TextInput
                        value={
                            search
                        }
                        onChangeText={
                            setSearch
                        }
                        placeholder="Tìm kiếm trên đoạn chat"
                        placeholderTextColor="#94A3B8"
                        className="ml-2 flex-1 text-[12px] text-[#172033]"
                    />
                </View>

                {/* FILTER */}

                <View className="mt-2.5 flex-row gap-2">
                    {(
                        [
                            "all",
                            "unread",
                            "read",
                        ] as FilterTab[]
                    ).map(
                        (
                            item,
                        ) => {
                            const labels:
                                Record<
                                    FilterTab,
                                    string
                                > =
                                {
                                    all:
                                        "Tất cả",

                                    unread:
                                        "Chưa đọc",

                                    read:
                                        "Đã đọc",
                                };

                            const active =
                                filter ===
                                item;

                            return (
                                <Pressable
                                    key={
                                        item
                                    }
                                    onPress={() =>
                                        setFilter(
                                            item,
                                        )
                                    }
                                    className={`rounded-full px-3 py-1.5 ${
                                        active
                                            ? "bg-[#CBD9E6]/60"
                                            : "bg-[#F8FAFC]"
                                    }`}
                                >
                                    <Text
                                        className={`text-[10px] font-medium ${
                                            active
                                                ? "text-[#2F416D]"
                                                : "text-[#64748B]"
                                        }`}
                                    >
                                        {
                                            labels[
                                                item
                                            ]
                                        }
                                    </Text>
                                </Pressable>
                            );
                        },
                    )}
                </View>
            </View>

            {/* ================================= */}
            {/* CHAT LIST */}
            {/* ================================= */}

            <FlatList
                data={
                    filteredRooms
                }
                keyExtractor={(
                    item,
                ) =>
                    String(
                        item.roomId,
                    )
                }
                refreshControl={
                    <RefreshControl
                        refreshing={
                            refreshing
                        }
                        onRefresh={() =>
                            void loadRooms(
                                true,
                            )
                        }
                    />
                }
                contentContainerStyle={{
                    padding:
                        10,

                    flexGrow:
                        filteredRooms.length
                            ? undefined
                            : 1,
                }}
                ListEmptyComponent={
                    <View className="flex-1 items-center justify-center px-8">
                        <Text className="text-[13px] font-medium text-[#64748B]">
                            {loading
                                ? "Đang tải đoạn chat..."
                                : "Không có đoạn chat nào phù hợp."}
                        </Text>
                    </View>
                }
                renderItem={({
                    item,
                }) => {
                    const unread =
                        Number(
                            item.unreadCount ||
                                0,
                        ) >
                        0;

                    const mine =
                        String(
                            item.lastSenderId,
                        ) ===
                            String(
                                userId,
                            ) ||
                        String(
                            item.senderId,
                        ) ===
                            String(
                                userId,
                            );

                    const preview =
                        `${
                            mine
                                ? "Bạn: "
                                : ""
                        }${
                            item.lastMessage ||
                            "Chưa có tin nhắn"
                        }`;

                    return (
                        <Pressable
                            onPress={() =>
                                void openRoom(
                                    item,
                                )
                            }
                            className="mb-1 flex-row items-center rounded-2xl px-2 py-3 active:bg-[#F6F8FB]"
                        >
                            <ChatAvatar
                                src={
                                    item.roomAvatar ||
                                    item.providerAvatarUrl
                                }
                                roomType={
                                    item.roomType
                                }
                                providerType={
                                    item.providerType
                                }
                                size="lg"
                            />

                            <View className="ml-3 flex-1">
                                <View className="flex-row items-center justify-between">
                                    <Text
                                        numberOfLines={
                                            1
                                        }
                                        className={`flex-1 pr-3 text-[14px] ${
                                            unread
                                                ? "font-bold text-[#172033]"
                                                : "font-medium text-[#334155]"
                                        }`}
                                    >
                                        {getDisplayName(
                                            item,
                                        )}
                                    </Text>

                                    <Text className="text-[9px] text-[#94A3B8]">
                                        {formatRoomTime(
                                            item.lastMessageAt,
                                        )}
                                    </Text>
                                </View>

                                <View className="mt-1 flex-row items-center">
                                    <Text
                                        numberOfLines={
                                            1
                                        }
                                        className={`flex-1 text-[11px] ${
                                            unread
                                                ? "font-semibold text-[#2F416D]"
                                                : "text-[#64748B]"
                                        }`}
                                    >
                                        {
                                            preview
                                        }
                                    </Text>

                                    {unread && (
                                        <View className="ml-2 h-2.5 w-2.5 rounded-full bg-[#587C8D]" />
                                    )}
                                </View>
                            </View>
                        </Pressable>
                    );
                }}
            />

            {/* ================================= */}
            {/* NOTIFICATION */}
            {/* ================================= */}

            <UserNotificationModal
                visible={
                    notificationVisible
                }
                onClose={() =>
                    setNotificationVisible(
                        false,
                    )
                }
                sections={
                    notificationSections
                }
            />
        </SafeAreaView>
    );
}