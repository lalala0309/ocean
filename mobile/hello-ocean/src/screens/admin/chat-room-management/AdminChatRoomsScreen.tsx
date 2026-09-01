import {
    Search,
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";

import AdminChatRoomListItem, {
    type AdminChatRoomListItemData,
} from "../../../components/admin/chat-room-management/AdminChatRoomListItem";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

type StatusFilter =
    | "ALL"
    | "ACTIVE"
    | "LOCKED"
    | "CLOSED";

const MOCK_CHAT_ROOMS: AdminChatRoomListItemData[] = [
    {
        id: "CR-0241",
        type: "PROVIDER_CUSTOMER",
        status: "ACTIVE",
        providerName:
            "Ocean Cleaning",
        lastActiveAt:
            "10:42",
        hasWarning: true,
    },
    {
        id: "CR-0238",
        type: "BOOKING",
        status: "LOCKED",
        providerName:
            "HomeFix",
        lastActiveAt:
            "10:31",
        hasWarning: true,
    },
    {
        id: "CR-0236",
        type: "PROVIDER_INTERNAL",
        status: "ACTIVE",
        providerName:
            "Clean House",
        lastActiveAt:
            "09:58",
    },
    {
        id: "CR-0232",
        type: "STAFF_PROVIDER",
        status: "ACTIVE",
        providerName:
            "Ocean Home Service",
        lastActiveAt:
            "09:35",
    },
    {
        id: "CR-0227",
        type: "BOOKING",
        status: "CLOSED",
        providerName:
            "Fast Repair",
        lastActiveAt:
            "Hôm qua",
    },
];

const STATUS_FILTERS: {
    label: string;
    value: StatusFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Đang mở",
            value: "ACTIVE",
        },
        {
            label: "Bị khóa",
            value: "LOCKED",
        },
        {
            label: "Đã đóng",
            value: "CLOSED",
        },
    ];

export default function AdminChatRoomsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const selectedStatus: StatusFilter =
        "ALL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Danh sách phòng chat"
                subtitle="Theo dõi và quản lý các phòng trò chuyện"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Title */}
                <View className="mb-5">
                    <Text className="text-2xl font-black text-text">
                        Phòng chat
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Xem phòng theo loại,
                        nhà cung cấp, trạng thái
                        và thời gian hoạt động.
                    </Text>
                </View>

                {/* Search + Filter */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm kiếm phòng chat",
                            );
                        }}
                        className="flex-1 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <Search
                            size={19}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm text-text-secondary"
                        >
                            Tìm Room ID,
                            cửa hàng...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Mở bộ lọc phòng chat",
                            );
                        }}
                        className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                    >
                        <SlidersHorizontal
                            size={20}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>

                {/* Status tabs */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-5"
                    contentContainerStyle={{
                        gap: 2,
                    }}
                >
                    {STATUS_FILTERS.map(
                        (filter) => {
                            const active =
                                filter.value ===
                                selectedStatus;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        console.log(
                                            "Lọc trạng thái:",
                                            filter.value,
                                        );
                                    }}
                                    className={`rounded-xl border px-4 py-2 ${active
                                        ? "border-primary bg-primary"
                                        : "border-border bg-white"
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-bold ${active
                                            ? "text-white"
                                            : "text-text-secondary"
                                            }`}
                                    >
                                        {
                                            filter.label
                                        }
                                    </Text>
                                </Pressable>
                            );
                        },
                    )}
                </ScrollView>

                {/* Result */}
                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        1.248 phòng
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Hoạt động gần nhất
                    </Text>
                </View>

                {/* Rooms */}
                {MOCK_CHAT_ROOMS.map(
                    (room) => (
                        <AdminChatRoomListItem
                            key={room.id}
                            room={room}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatRoomDetail",
                                    {
                                        roomId:
                                            room.id,
                                    },
                                );
                            }}
                        />
                    ),
                )}

                {/* Load more */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Tải thêm phòng",
                        );
                    }}
                    className="mb-5 mt-1 items-center justify-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Text className="text-sm font-bold text-primary">
                        Xem thêm phòng
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
