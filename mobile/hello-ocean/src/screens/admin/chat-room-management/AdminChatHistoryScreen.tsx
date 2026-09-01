import {
    Search,
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminChatHistorySummary from "../../../components/admin/chat-room-management/history/AdminChatHistorySummary";

import AdminChatHistoryFilterBar, {
    type ChatHistoryFilter,
} from "../../../components/admin/chat-room-management/history/AdminChatHistoryFilterBar";

import AdminChatHistoryItem, {
    type AdminChatHistoryItemData,
} from "../../../components/admin/chat-room-management/history/AdminChatHistoryItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const MOCK_HISTORY: AdminChatHistoryItemData[] =
    [
        {
            id: "HIS-0128",

            targetType:
                "REPORT",

            targetId:
                "RP-0082",

            targetLabel:
                "RP-0082",

            action:
                "Xác nhận báo cáo vi phạm",

            description:
                "Báo cáo được xác nhận có hành vi giao dịch ngoài nền tảng.",

            adminName:
                "Admin Ocean",

            time:
                "11:00",
        },

        {
            id: "HIS-0127",

            targetType:
                "RESTRICTION",

            targetId:
                "RST-0041",

            targetLabel:
                "RST-0041",

            action:
                "Áp dụng cấm chat tạm thời",

            description:
                "Hạn chế trò chuyện được áp dụng cho Minh Anh Home Care.",

            adminName:
                "Admin Ocean",

            time:
                "11:02",
        },

        {
            id: "HIS-0126",

            targetType:
                "MESSAGE",

            targetId:
                "MSG-1452",

            targetLabel:
                "MSG-1452",

            action:
                "Ẩn nội dung vi phạm",

            description:
                "Tin nhắn chứa thông tin liên hệ đã được ẩn khỏi phòng chat.",

            adminName:
                "Admin Ocean",

            time:
                "11:08",
        },

        {
            id: "HIS-0125",

            targetType:
                "ROOM",

            targetId:
                "CR-0241",

            targetLabel:
                "CR-0241",

            action:
                "Khóa phòng chat",

            description:
                "Phòng chat bị khóa trong quá trình xử lý tranh chấp.",

            adminName:
                "Admin Ocean",

            time:
                "11:15",
        },

        {
            id: "HIS-0124",

            targetType:
                "PROVIDER",

            targetId:
                201,

            targetLabel:
                "Minh Anh Home Care",

            action:
                "Cảnh cáo nhà cung cấp",

            description:
                "Tài khoản nhận cảnh cáo sau khi xác nhận vi phạm Chat.",

            adminName:
                "Admin Ocean",

            time:
                "10:58",
        },

        {
            id: "HIS-0123",

            targetType:
                "USER",

            targetId:
                12,

            targetLabel:
                "Lê Văn Nam",

            action:
                "Cấm chat vĩnh viễn",

            description:
                "Người dùng bị cấm chat sau nhiều lần vi phạm.",

            adminName:
                "Admin Ocean",

            time:
                "09:30",
        },
    ];

export default function AdminChatHistoryScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedFilter,
        setSelectedFilter,
    ] =
        useState<ChatHistoryFilter>(
            "ALL",
        );

    const filteredHistory =
        MOCK_HISTORY.filter(
            (item) => {
                if (
                    selectedFilter ===
                    "ALL"
                ) {
                    return true;
                }

                if (
                    selectedFilter ===
                    "ACCOUNT"
                ) {
                    return (
                        item.targetType ===
                        "USER" ||
                        item.targetType ===
                        "PROVIDER"
                    );
                }

                return (
                    item.targetType ===
                    selectedFilter
                );
            },
        );

    const openTarget = (
        item:
            AdminChatHistoryItemData,
    ) => {
        switch (
        item.targetType
        ) {
            case "ROOM":
                navigation.navigate(
                    "AdminChatRoomDetail",
                    {
                        roomId:
                            String(
                                item.targetId,
                            ),
                    },
                );

                return;

            case "MESSAGE":
                navigation.navigate(
                    "AdminChatMessageDetail",
                    {
                        contentId:
                            String(
                                item.targetId,
                            ),
                    },
                );

                return;

            case "REPORT":
                navigation.navigate(
                    "AdminChatReportDetail",
                    {
                        reportId:
                            String(
                                item.targetId,
                            ),
                    },
                );

                return;

            case "RESTRICTION":
                navigation.navigate(
                    "AdminChatRestrictionDetail",
                    {
                        restrictionId:
                            String(
                                item.targetId,
                            ),
                    },
                );

                return;

            case "USER":
                navigation.navigate(
                    "AdminUserDetail",
                    {
                        userId:
                            Number(
                                item.targetId,
                            ),
                    },
                );

                return;

            case "PROVIDER":
                navigation.navigate(
                    "AdminProviderDetail",
                    {
                        providerId:
                            Number(
                                item.targetId,
                            ),
                    },
                );

                return;
        }
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Lịch sử xử lý"
                subtitle="Nhật ký quản trị phòng chat"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Title */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Lịch sử xử lý
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi các thao
                        tác quản trị đối
                        với phòng chat,
                        nội dung, báo cáo
                        và tài khoản.
                    </Text>
                </View>

                {/* Summary */}
                <View className="mb-6">
                    <AdminChatHistorySummary />
                </View>

                {/* Search */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm lịch sử",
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
                            Tìm đối tượng,
                            hành động,
                            Admin...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Bộ lọc nâng cao",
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

                {/* Filter */}
                <View className="mb-5">
                    <AdminChatHistoryFilterBar
                        value={
                            selectedFilter
                        }
                        onChange={
                            setSelectedFilter
                        }
                    />
                </View>

                {/* Result */}
                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        {
                            filteredHistory.length
                        }{" "}
                        hoạt động
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Mới nhất trước
                    </Text>
                </View>

                {/* List */}
                {filteredHistory.map(
                    (item) => (
                        <AdminChatHistoryItem
                            key={
                                item.id
                            }
                            item={
                                item
                            }
                            onPress={() => {
                                openTarget(
                                    item,
                                );
                            }}
                        />
                    ),
                )}

                {/* Empty */}
                {filteredHistory.length ===
                    0 && (
                        <View className="mb-5 items-center rounded-2xl border border-border bg-white px-5 py-10">
                            <Text className="text-sm font-black text-text">
                                Chưa có lịch
                                sử
                            </Text>

                            <Text className="mt-1 text-center text-xs leading-5 text-text-secondary">
                                Không có hoạt
                                động nào thuộc
                                nhóm đang chọn.
                            </Text>
                        </View>
                    )}

                {/* More */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Tải thêm lịch sử",
                        );
                    }}
                    className="mb-5 mt-1 items-center justify-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Text className="text-sm font-bold text-primary">
                        Xem thêm lịch sử
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
