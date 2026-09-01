import {
    FileImage,
    Link2,
    MessageSquareText,
    Search,
    ShieldAlert,
    SlidersHorizontal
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
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminChatMessageReviewItem, {
    type AdminChatMessageReviewItemData,
} from "../../../components/admin/chat-room-management/messages/AdminChatMessageReviewItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

type ContentFilter =
    | "ALL"
    | "MESSAGE"
    | "IMAGE"
    | "FILE"
    | "LINK";

const SUMMARY_STATS = [
    {
        label: "Bị gắn cờ",
        value: "18",
        icon: ShieldAlert,
    },
    {
        label: "Tin nhắn",
        value: "11",
        icon: MessageSquareText,
    },
    {
        label: "Ảnh / tệp",
        value: "5",
        icon: FileImage,
    },
    {
        label: "Liên kết",
        value: "2",
        icon: Link2,
    },
];

const CONTENT_FILTERS: {
    label: string;
    value: ContentFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Tin nhắn",
            value: "MESSAGE",
        },
        {
            label: "Hình ảnh",
            value: "IMAGE",
        },
        {
            label: "Tệp",
            value: "FILE",
        },
        {
            label: "Liên kết",
            value: "LINK",
        },
    ];

const MOCK_CONTENTS: AdminChatMessageReviewItemData[] =
    [
        {
            id: "MSG-1452",
            roomId: "CR-0241",
            senderName:
                "Nguyễn Văn A",
            contentType:
                "MESSAGE",
            status: "FLAGGED",
            reason:
                "Phát hiện dấu hiệu chia sẻ số điện thoại.",
            preview:
                "Bạn gọi cho mình theo số này để trao đổi nhanh hơn nhé...",
            time: "10:42",
        },
        {
            id: "MSG-1448",
            roomId: "CR-0241",
            senderName:
                "Ocean Cleaning",
            contentType:
                "MESSAGE",
            status: "FLAGGED",
            reason:
                "Có dấu hiệu hướng giao dịch ra ngoài Ocean.",
            preview:
                "Nếu thanh toán trực tiếp thì bên mình có thể hỗ trợ giá khác...",
            time: "10:31",
        },
        {
            id: "IMG-0328",
            roomId: "CR-0238",
            senderName:
                "HomeFix",
            contentType:
                "IMAGE",
            status: "REPORTED",
            reason:
                "Hình ảnh bị người dùng báo cáo.",
            preview:
                "Hình ảnh đính kèm trong cuộc trò chuyện.",
            time: "09:58",
        },
        {
            id: "LINK-0192",
            roomId: "CR-0232",
            senderName:
                "Ocean Home Service",
            contentType:
                "LINK",
            status: "FLAGGED",
            reason:
                "Đường dẫn ngoài nền tảng cần được kiểm tra.",
            preview:
                "https://external-service.example/...",
            time: "09:35",
        },
        {
            id: "FILE-0084",
            roomId: "CR-0227",
            senderName:
                "Fast Repair",
            contentType:
                "FILE",
            status: "HIDDEN",
            reason:
                "Tệp đã bị ẩn sau khi xác nhận vi phạm.",
            preview:
                "bao-gia-dich-vu.pdf",
            time: "Hôm qua",
        },
    ];

export default function AdminChatMessageManagementScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const selectedFilter: ContentFilter =
        "ALL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Tin nhắn và tệp"
                subtitle="Kiểm tra nội dung có dấu hiệu vi phạm"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Title */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Nội dung cần kiểm tra
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi tin nhắn,
                        hình ảnh, tệp và đường
                        dẫn bị báo cáo hoặc
                        được hệ thống gắn cờ.
                    </Text>
                </View>

                {/* Summary */}
                <View className="mb-6 overflow-hidden rounded-2xl border border-border bg-white">
                    <View className="flex-row border-b border-border">
                        <SummaryItem
                            {...SUMMARY_STATS[0]}
                            showRightDivider
                        />

                        <SummaryItem
                            {...SUMMARY_STATS[1]}
                        />
                    </View>

                    <View className="flex-row">
                        <SummaryItem
                            {...SUMMARY_STATS[2]}
                            showRightDivider
                        />

                        <SummaryItem
                            {...SUMMARY_STATS[3]}
                        />
                    </View>
                </View>

                {/* Search */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm nội dung",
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
                            Tìm Message ID,
                            Room ID, người
                            gửi...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Mở bộ lọc",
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
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-5"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {CONTENT_FILTERS.map(
                        (filter) => {
                            const active =
                                selectedFilter ===
                                filter.value;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        console.log(
                                            "Lọc:",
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

                {/* Result header */}
                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        18 nội dung
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Mới nhất trước
                    </Text>
                </View>

                {/* Content list */}
                {MOCK_CONTENTS.map(
                    (item) => (
                        <AdminChatMessageReviewItem
                            key={
                                item.id
                            }
                            item={item}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatMessageDetail",
                                    {
                                        contentId:
                                            item.id,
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
                            "Tải thêm",
                        );
                    }}
                    className="mb-5 mt-1 items-center justify-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Text className="text-sm font-bold text-primary">
                        Xem thêm nội dung
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function SummaryItem({
    label,
    value,
    icon: Icon,
    showRightDivider = false,
}: {
    label: string;
    value: string;
    icon: typeof MessageSquareText;
    showRightDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <Text className="text-2xl font-black text-text">
                {value}
            </Text>

            <Text className="mt-1 text-[13px] font-bold text-text">
                {label}
            </Text>
        </View>
    );
}
