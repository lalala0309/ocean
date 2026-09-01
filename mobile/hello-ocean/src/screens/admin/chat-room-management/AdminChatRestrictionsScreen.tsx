import {
    Ban,
    Clock3,
    FileX2,
    Infinity,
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

import AdminChatRestrictionListItem, {
    type AdminChatRestrictionListItemData,
} from "../../../components/admin/chat-room-management/restrictions/AdminChatRestrictionListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type RestrictionFilter =
    | "ALL"
    | "TEMPORARY_CHAT_BAN"
    | "PERMANENT_CHAT_BAN"
    | "FILE_BLOCK"
    | "LINK_BLOCK";

/* =========================
   STATS
========================= */

const SUMMARY_STATS = [
    {
        label: "Đang hạn chế",
        value: "18",
        icon: Ban,
    },
    {
        label: "Cấm tạm thời",
        value: "9",
        icon: Clock3,
    },
    {
        label: "Cấm vĩnh viễn",
        value: "3",
        icon: Infinity,
    },
    {
        label: "Khóa nội dung",
        value: "6",
        icon: FileX2,
    },
];

/* =========================
   FILTER
========================= */

const FILTERS: {
    label: string;
    value: RestrictionFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Cấm tạm thời",
            value:
                "TEMPORARY_CHAT_BAN",
        },
        {
            label: "Cấm vĩnh viễn",
            value:
                "PERMANENT_CHAT_BAN",
        },
        {
            label: "Khóa tệp",
            value: "FILE_BLOCK",
        },
        {
            label: "Khóa link",
            value: "LINK_BLOCK",
        },
    ];

/* =========================
   MOCK DATA
========================= */

const MOCK_RESTRICTIONS: AdminChatRestrictionListItemData[] =
    [
        {
            id: "RST-0041",

            targetId: 201,

            targetType:
                "PROVIDER",

            targetName:
                "Minh Anh Home Care",

            restrictionType:
                "TEMPORARY_CHAT_BAN",

            reportId:
                "RP-0082",
        },

        {
            id: "RST-0039",

            targetId: 12,

            targetType:
                "USER",

            targetName:
                "Lê Văn Nam",

            restrictionType:
                "PERMANENT_CHAT_BAN",

            reportId:
                "RP-0079",
        },

        {
            id: "RST-0037",

            targetId: 205,

            targetType:
                "PROVIDER",

            targetName:
                "Fast Repair",

            restrictionType:
                "FILE_BLOCK",
        },

        {
            id: "RST-0035",

            targetId: 18,

            targetType:
                "USER",

            targetName:
                "Trần Quốc Huy",

            restrictionType:
                "LINK_BLOCK",
        },

        {
            id: "RST-0033",

            targetId: 21,

            targetType:
                "USER",

            targetName:
                "Nguyễn Hoàng",

            restrictionType:
                "TEMPORARY_CHAT_BAN",
        },

        {
            id: "RST-0031",

            targetId: 209,

            targetType:
                "PROVIDER",

            targetName:
                "Clean House",

            restrictionType:
                "FILE_BLOCK",
        },
    ];

/* =========================
   SCREEN
========================= */

export default function AdminChatRestrictionsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedFilter,
        setSelectedFilter,
    ] =
        useState<RestrictionFilter>(
            "ALL",
        );

    const filteredRestrictions =
        selectedFilter ===
            "ALL"
            ? MOCK_RESTRICTIONS
            : MOCK_RESTRICTIONS.filter(
                (item) =>
                    item.restrictionType ===
                    selectedFilter,
            );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Hạn chế trò chuyện"
                subtitle="Quản lý quyền trò chuyện của tài khoản"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Title */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Hạn chế trò chuyện
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi tài khoản
                        đang bị cấm chat
                        hoặc hạn chế gửi
                        nội dung.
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
                                "Tìm hạn chế",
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
                            Tìm người dùng,
                            nhà cung cấp...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Mở bộ lọc nâng cao",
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

                {/* Filters */}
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
                    {FILTERS.map(
                        (filter) => {
                            const active =
                                filter.value ===
                                selectedFilter;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        setSelectedFilter(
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

                {/* Count */}
                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        {
                            filteredRestrictions.length
                        }{" "}
                        hạn chế
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Đang áp dụng
                    </Text>
                </View>

                {/* List */}
                {filteredRestrictions.map(
                    (item) => (
                        <AdminChatRestrictionListItem
                            key={
                                item.id
                            }
                            item={
                                item
                            }
                            onPressTarget={() => {
                                if (
                                    item.targetType ===
                                    "PROVIDER"
                                ) {
                                    navigation.navigate(
                                        "AdminProviderDetail",
                                        {
                                            providerId:
                                                item.targetId,
                                        },
                                    );

                                    return;
                                }

                                navigation.navigate(
                                    "AdminUserDetail",
                                    {
                                        userId:
                                            item.targetId,
                                    },
                                );
                            }}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatRestrictionDetail",
                                    {
                                        restrictionId:
                                            item.id,
                                    },
                                );
                            }}
                        />
                    ),
                )}

                {/* Empty */}
                {filteredRestrictions.length ===
                    0 && (
                        <View className="mb-5 items-center rounded-2xl border border-border bg-white px-5 py-10">
                            <Ban
                                size={30}
                                color="#94A3B8"
                            />

                            <Text className="mt-3 text-sm font-black text-text">
                                Không có hạn
                                chế
                            </Text>

                            <Text className="mt-1 text-center text-xs leading-5 text-text-secondary">
                                Không có tài
                                khoản nào thuộc
                                nhóm hạn chế
                                này.
                            </Text>
                        </View>
                    )}

                {/* More */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Xem thêm hạn chế",
                        );
                    }}
                    className="mb-5 mt-1 items-center justify-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Text className="text-sm font-bold text-primary">
                        Xem thêm
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   SUMMARY
========================= */

function SummaryItem({
    label,
    value,
    icon: Icon,
    showRightDivider = false,
}: {
    label: string;

    value: string;

    icon: typeof Ban;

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
