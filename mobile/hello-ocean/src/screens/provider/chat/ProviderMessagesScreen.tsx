import React, {
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    RefreshControl,
    Text,
    TextInput,
    View,
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import {
    Ionicons,
} from "@expo/vector-icons";

import type {
    Client,
    IMessage,
    StompSubscription,
} from "@stomp/stompjs";

import {
    createChatClient,
} from "../../../websocket/ChatSocket";

import {
    getMyChatRooms,
    type ChatRoom,
} from "../../../api/ChatApi";

import ProviderHeader from "../../../components/provider/ProviderHeader";
import {
    AuthContext,
} from "../../../contexts/AuthContext";
import ProviderLayout from "../../../layouts/ProviderLayout";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

export default function ProviderMessagesScreen() {
    const auth = useContext(AuthContext);

    const user = auth?.user;

    const [rooms, setRooms] =
        useState<ChatRoom[]>([]);

    const clientRef =
        useRef<Client | null>(null);

    const roomListSubscriptionRef =
        useRef<StompSubscription | null>(
            null,
        );

    const navigation =
        useNavigation<
            NativeStackNavigationProp<
                ProviderStackParamList
            >
        >();

    const [
        isLoading,
        setIsLoading,
    ] = useState(true);

    const [
        isRefreshing,
        setIsRefreshing,
    ] = useState(false);

    const [
        searchQuery,
        setSearchQuery,
    ] = useState("");

    const [
        errorMessage,
        setErrorMessage,
    ] = useState<string | null>(
        null,
    );

    const getImageUrl = (
        url?: string | null,
    ) => {
        if (!url) {
            return null;
        }

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_BASE_URL}${url}`;
    };

    const formatRoomTime = (
        dateValue?: string | null,
    ) => {
        if (!dateValue) {
            return "";
        }

        const date =
            new Date(dateValue);

        const now =
            new Date();

        const sameDay =
            date.getFullYear() ===
                now.getFullYear() &&
            date.getMonth() ===
                now.getMonth() &&
            date.getDate() ===
                now.getDate();

        if (sameDay) {
            return date.toLocaleTimeString(
                "vi-VN",
                {
                    hour: "2-digit",
                    minute: "2-digit",
                },
            );
        }

        return date.toLocaleDateString(
            "vi-VN",
            {
                day: "2-digit",
                month: "2-digit",
            },
        );
    };

    const getRoomName = (
        room: ChatRoom,
    ) => {
        if (
            room.roomType ===
            "STORE_CUSTOMER"
        ) {
            return (
                room.targetDisplayName ||
                room.roomName ||
                "Khách hàng"
            );
        }

        if (
            room.roomType ===
            "OWNER_STAFF"
        ) {
            return (
                room.targetDisplayName ||
                room.roomName ||
                "Nhân viên"
            );
        }

        if (
            room.roomType ===
            "BOOKING_STAFF_CUSTOMER"
        ) {
            return (
                room.targetDisplayName ||
                room.roomName ||
                "Khách hàng theo đơn"
            );
        }

        if (
            room.roomType ===
            "INTERNAL_STORE"
        ) {
            const providerName =
                room.providerName ||
                room.roomName ||
                "Cửa hàng";

            return `${providerName} - Nội bộ`;
        }

        return (
            room.targetDisplayName ||
            room.roomName ||
            room.providerName ||
            "Đoạn chat"
        );
    };

    const getRoomTypeText = (
        room: ChatRoom,
    ) => {
        if (
            room.roomType ===
            "STORE_CUSTOMER"
        ) {
            return "Khách hàng";
        }

        if (
            room.roomType ===
            "OWNER_STAFF"
        ) {
            return "Nhân viên";
        }

        if (
            room.roomType ===
            "BOOKING_STAFF_CUSTOMER"
        ) {
            return (
                room.roomName ||
                "Khách hàng theo đơn"
            );
        }

        if (
            room.roomType ===
            "INTERNAL_STORE"
        ) {
            return "Kênh chat chung";
        }

        return null;
    };

    const getRoomPreview = (
        room: ChatRoom,
    ) => {
        const text =
            room.lastMessage ||
            "Chưa có tin nhắn";

        if (
            room.lastSenderId ===
            user?.authId
        ) {
            return `Bạn: ${text}`;
        }

        return text;
    };

    const loadRooms =
        useCallback(
            async (
                refreshing = false,
            ) => {
                if (!user?.authId) {
                    setErrorMessage(
                        "Không tìm thấy thông tin tài khoản.",
                    );

                    setIsLoading(false);
                    return;
                }

                try {
                    setErrorMessage(null);

                    if (refreshing) {
                        setIsRefreshing(true);
                    } else {
                        setIsLoading(true);
                    }

                    console.log(
                        "LOAD CHAT ROOMS authId:",
                        user.authId,
                    );

                   const response =
                        await getMyChatRooms(
                            user.authId,
                        );

                    console.log(
                        "CHAT ROOMS:",
                        response.data,
                    );

                    const roomList =
                        Array.isArray(response.data)
                            ? response.data
                            : [];

                    const sorted =
                        [...roomList].sort(
                            (a, b) =>
                                new Date(
                                    b.lastMessageAt ||
                                        0,
                                ).getTime() -
                                new Date(
                                    a.lastMessageAt ||
                                        0,
                                ).getTime(),
                        );

                    setRooms(sorted);
                } catch (error) {
                    console.error(
                        "LOAD CHAT ROOMS ERROR:",
                        error,
                    );

                    setErrorMessage(
                        "Không thể tải danh sách tin nhắn.",
                    );
                } finally {
                    setIsLoading(false);
                    setIsRefreshing(false);
                }
            },
            [user?.authId],
        );

    useEffect(() => {
        void loadRooms();
    }, [loadRooms]);

    const filteredRooms =
        useMemo(() => {
            const keyword =
                searchQuery
                    .trim()
                    .toLowerCase();

            if (!keyword) {
                return rooms;
            }

            return rooms.filter(
                (room) => {
                    const roomName =
                        getRoomName(
                            room,
                        ).toLowerCase();

                    const lastMessage =
                        (
                            room.lastMessage ||
                            ""
                        ).toLowerCase();

                    return (
                        roomName.includes(
                            keyword,
                        ) ||
                        lastMessage.includes(
                            keyword,
                        )
                    );
                },
            );
        }, [
            rooms,
            searchQuery,
        ]);
    
    useEffect(() => {
        if (!user?.authId) {
            return;
        }

        const client =
            createChatClient(
                user.authId,
            );

        client.onConnect = () => {
            console.log(
                "CHAT ROOM LIST WEBSOCKET CONNECTED",
            );

            roomListSubscriptionRef.current =
                client.subscribe(
                    `/topic/chat/users/${user.authId}/rooms`,
                    (
                        frame: IMessage,
                    ) => {
                        console.log(
                            "CHAT ROOM UPDATE EVENT:",
                            frame.body,
                        );

                        void loadRooms();
                    },
                );
        };

        client.onStompError = (
            frame,
        ) => {
            console.error(
                "CHAT ROOM LIST STOMP ERROR:",
                frame.headers[
                    "message"
                ],
            );
        };

        client.activate();

        clientRef.current =
            client;

        return () => {
            console.log(
                "CLEANUP CHAT ROOM LIST WEBSOCKET",
            );

            roomListSubscriptionRef.current =
                null;

            clientRef.current =
                null;

            void client.deactivate();
        };
    }, [
        user?.authId,
        loadRooms,
    ]);

    const renderRoom = ({
        item,
    }: {
        item: ChatRoom;
    }) => {
        const roomName =
            getRoomName(item);

        const roomTypeText =
            getRoomTypeText(item);

        const avatarUrl =
            getImageUrl(
                item.targetAvatarUrl ||
                    item.avatarUrl,
            );

        const unreadCount =
            item.unreadCount ?? 0;

        return (
            <Pressable
                className="mx-4 mb-2 flex-row items-center rounded-2xl bg-white px-4 py-3"
                onPress={() => {
                    const avatarUrl =
                        item.targetAvatarUrl ||
                        item.avatarUrl ||
                        null;

                    navigation.navigate(
                        "ProviderChatDetail",
                        {
                            roomId: item.roomId,
                            roomName:
                                getRoomName(item),
                            roomType:
                                item.roomType,
                            avatarUrl,
                        },
                    );
                }}
            >
                {avatarUrl ? (
                    <Image
                        source={{
                            uri: avatarUrl,
                        }}
                        className="h-12 w-12 rounded-full bg-slate-100"
                    />
                ) : (
                    <View className="h-12 w-12 items-center justify-center rounded-full bg-[#DCECF1]">
                        <Text className="text-[17px] font-bold text-[#294C5A]">
                            {roomName
                                .charAt(0)
                                .toUpperCase()}
                        </Text>
                    </View>
                )}

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center justify-between">
                        <Text
                            numberOfLines={1}
                            className={`mr-3 flex-1 text-[14px] text-[#203F4A] ${
                                unreadCount > 0
                                    ? "font-bold"
                                    : "font-semibold"
                            }`}
                        >
                            {roomName}
                        </Text>

                        <Text className="text-[11px] text-[#78909A]">
                            {formatRoomTime(
                                item.lastMessageAt,
                            )}
                        </Text>
                    </View>

                    {roomTypeText && (
                        <Text
                            numberOfLines={1}
                            className="mt-0.5 text-[10px] font-medium text-[#587C8D]"
                        >
                            {roomTypeText}
                        </Text>
                    )}

                    <View className="mt-1 flex-row items-center">
                        <Text
                            numberOfLines={1}
                            className={`flex-1 text-[12px] ${
                                unreadCount > 0
                                    ? "font-semibold text-[#365C69]"
                                    : "text-[#71878F]"
                            }`}
                        >
                            {getRoomPreview(
                                item,
                            )}
                        </Text>

                        {unreadCount > 0 && (
                            <View className="ml-2 min-w-[20px] items-center justify-center rounded-full bg-[#315E6C] px-1.5 py-0.5">
                                <Text className="text-[10px] font-bold text-white">
                                    {unreadCount >
                                    99
                                        ? "99+"
                                        : unreadCount}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </Pressable>
        );
    };

    return (
        <ProviderLayout>
            <ProviderHeader />

            <View className="flex-1">
                <View className="px-4 pb-3 pt-2">
                    <Text className="text-[22px] font-bold text-[#203F4A]">
                        Tin nhắn
                    </Text>

                    <Text className="mt-1 text-[12px] text-[#71878F]">
                        Trao đổi với khách hàng và nhân viên
                    </Text>
                </View>

                <View className="px-4 pb-3">
                    <View className="flex-row items-center rounded-2xl bg-white px-3">
                        <Ionicons
                            name="search-outline"
                            size={19}
                            color="#78909A"
                        />

                        <TextInput
                            value={
                                searchQuery
                            }
                            onChangeText={
                                setSearchQuery
                            }
                            placeholder="Tìm kiếm đoạn chat..."
                            placeholderTextColor="#9AAEB5"
                            className="ml-2 flex-1 py-3 text-[13px] text-[#203F4A]"
                        />

                        {searchQuery.length >
                            0 && (
                            <Pressable
                                onPress={() =>
                                    setSearchQuery(
                                        "",
                                    )
                                }
                            >
                                <Ionicons
                                    name="close-circle"
                                    size={18}
                                    color="#9AAEB5"
                                />
                            </Pressable>
                        )}
                    </View>
                </View>

                {isLoading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="small"
                            color="#315E6C"
                        />

                        <Text className="mt-3 text-[13px] text-[#71878F]">
                            Đang tải tin nhắn...
                        </Text>
                    </View>
                ) : errorMessage ? (
                    <View className="flex-1 items-center justify-center px-6">
                        <Ionicons
                            name="chatbubble-ellipses-outline"
                            size={42}
                            color="#9AAEB5"
                        />

                        <Text className="mt-3 text-center text-[13px] text-[#71878F]">
                            {errorMessage}
                        </Text>

                        <Pressable
                            onPress={() =>
                                void loadRooms()
                            }
                            className="mt-4 rounded-xl bg-[#315E6C] px-5 py-2.5"
                        >
                            <Text className="text-[12px] font-bold text-white">
                                Thử lại
                            </Text>
                        </Pressable>
                    </View>
                ) : (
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
                        renderItem={
                            renderRoom
                        }
                        contentContainerStyle={{
                            paddingTop: 4,
                            paddingBottom: 24,
                            flexGrow:
                                filteredRooms.length ===
                                0
                                    ? 1
                                    : undefined,
                        }}
                        refreshControl={
                            <RefreshControl
                                refreshing={
                                    isRefreshing
                                }
                                onRefresh={() =>
                                    void loadRooms(
                                        true,
                                    )
                                }
                            />
                        }
                        ListEmptyComponent={
                            <View className="flex-1 items-center justify-center px-6">
                                <Ionicons
                                    name="chatbubbles-outline"
                                    size={44}
                                    color="#9AAEB5"
                                />

                                <Text className="mt-3 text-center text-[13px] font-semibold text-[#5C747D]">
                                    Chưa có cuộc trò chuyện
                                </Text>

                                <Text className="mt-1 text-center text-[12px] text-[#8BA0A8]">
                                    Các cuộc trò chuyện sẽ xuất hiện tại đây.
                                </Text>
                            </View>
                        }
                    />
                )}
            </View>
        </ProviderLayout>
    );
}