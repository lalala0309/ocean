import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    AlertTriangle,
    ShieldCheck,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";

import AdminModerationListItem from "../../../components/admin/moderation/AdminModerationListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminModerationItem,
    AdminModerationStatusFilter,
} from "../../../types/admin/moderation";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminModeration"
    >;

const mockModerations: AdminModerationItem[] =
    [
        {
            moderationId: 3001,

            contentType: "TEXT",
            source: "CHAT",

            status: "PENDING",
            severity: "HIGH",

            detectionType: "AI",

            contentText:
                "Liên hệ trực tiếp qua số điện thoại để trao đổi giá bên ngoài hệ thống.",

            imageUrl: null,

            reason:
                "Nội dung có dấu hiệu hướng người dùng giao dịch ngoài nền tảng.",

            detectedKeywords: [
                "số điện thoại",
                "bên ngoài",
            ],

            confidence: 0.94,

            userId: 31,
            userName:
                "Đỗ Tuấn Kiệt",

            providerId: null,
            providerName: null,

            sourceId: 80001,

            createdAt:
                "2026-08-07T14:20:00",
        },

        {
            moderationId: 3002,

            contentType: "TEXT",
            source: "REVIEW",

            status:
                "NEED_REVIEW",

            severity: "MEDIUM",

            detectionType:
                "REPORT",

            contentText:
                "Dịch vụ tệ, nhân viên làm việc cực kỳ thiếu chuyên nghiệp.",

            imageUrl: null,

            reason:
                "Đánh giá được nhà cung cấp báo cáo là có nội dung công kích.",

            detectedKeywords: [],

            confidence: null,

            userId: 18,
            userName:
                "Trần Minh Trang",

            providerId: 201,
            providerName:
                "Minh Anh Home Care",

            sourceId: 9901,

            createdAt:
                "2026-08-07T13:10:00",
        },

        {
            moderationId: 3003,

            contentType: "IMAGE",
            source: "SERVICE",

            status: "BLOCKED",

            severity: "HIGH",

            detectionType: "AI",

            contentText:
                "Ảnh quảng bá dịch vụ",

            imageUrl:
                "https://picsum.photos/seed/moderation-3003/700/500",

            reason:
                "Hình ảnh có nội dung không phù hợp với danh mục dịch vụ.",

            detectedKeywords: [],

            confidence: 0.91,

            providerId: 204,
            providerName:
                "Điện lạnh Thành Công",

            sourceId: 1008,

            createdAt:
                "2026-08-07T11:40:00",

            reviewedAt:
                "2026-08-07T12:00:00",

            reviewedBy:
                "Admin Ocean",

            adminNote:
                "Ảnh đã bị chặn khỏi trang dịch vụ.",
        },

        {
            moderationId: 3004,

            contentType: "TEXT",
            source: "PROFILE",

            status: "APPROVED",

            severity: "LOW",

            detectionType: "RULE",

            contentText:
                "Chuyên cung cấp dịch vụ vệ sinh tại nhà khu vực Cần Thơ.",

            imageUrl: null,

            reason:
                "Rule phát hiện từ khóa cần kiểm tra nhưng nội dung không vi phạm.",

            detectedKeywords: [
                "tại nhà",
            ],

            confidence: null,

            providerId: 202,
            providerName:
                "Clean House",

            sourceId: 202,

            createdAt:
                "2026-08-07T09:30:00",

            reviewedAt:
                "2026-08-07T09:45:00",

            reviewedBy:
                "Admin Ocean",
        },

        {
            moderationId: 3005,

            contentType: "IMAGE",
            source: "CHAT",

            status: "PENDING",

            severity: "MEDIUM",

            detectionType: "AI",

            contentText: null,

            imageUrl:
                "https://picsum.photos/seed/moderation-3005/700/500",

            reason:
                "Ảnh trong đoạn chat cần xác minh nội dung.",

            detectedKeywords: [],

            confidence: 0.78,

            userId: 44,
            userName:
                "Nguyễn Quốc Bảo",

            sourceId: 88001,

            createdAt:
                "2026-08-07T15:30:00",
        },
    ];

const statusOptions: {
    key: AdminModerationStatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "PENDING",
            label: "Chờ xử lý",
        },
        {
            key: "NEED_REVIEW",
            label: "Cần xem lại",
        },
        {
            key: "APPROVED",
            label: "Cho phép",
        },
        {
            key: "BLOCKED",
            label: "Đã chặn",
        },
    ];

export default function AdminModerationScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState<AdminModerationStatusFilter>(
            "ALL",
        );

    const filteredItems =
        useMemo(() => {
            const search =
                normalizeText(
                    keyword,
                );

            return mockModerations.filter(
                (item) => {
                    const matchesSearch =
                        !search ||
                        normalizeText(
                            item.contentText ??
                            "",
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            item.userName ??
                            "",
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            item.providerName ??
                            "",
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            item.reason,
                        ).includes(
                            search,
                        );

                    const matchesStatus =
                        statusFilter ===
                        "ALL" ||
                        item.status ===
                        statusFilter;

                    return (
                        matchesSearch &&
                        matchesStatus
                    );
                },
            );
        }, [
            keyword,
            statusFilter,
        ]);

    const pendingCount =
        mockModerations.filter(
            (item) =>
                item.status ===
                "PENDING" ||
                item.status ===
                "NEED_REVIEW",
        ).length;

    const blockedCount =
        mockModerations.filter(
            (item) =>
                item.status ===
                "BLOCKED",
        ).length;

    const getStatusCount = (
        status:
            AdminModerationStatusFilter,
    ) => {
        if (status === "ALL") {
            return mockModerations.length;
        }

        return mockModerations.filter(
            (item) =>
                item.status ===
                status,
        ).length;
    };

    const resetFilter = () => {
        setKeyword("");
        setStatusFilter("ALL");
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Kiểm duyệt nội dung"
                subtitle={`${mockModerations.length} nội dung`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-3 pb-10 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                <View className="mb-3 flex-row gap-2">
                    <SummaryCard
                        label="Cần xử lý"
                        value={String(
                            pendingCount,
                        )}
                        icon={
                            AlertTriangle
                        }
                    />

                    <SummaryCard
                        label="Đã chặn"
                        value={String(
                            blockedCount,
                        )}
                        icon={
                            ShieldCheck
                        }
                    />
                </View>

                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm nội dung, người dùng..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-3"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {statusOptions.map(
                        (option) => (
                            <AdminFilterChip
                                key={
                                    option.key
                                }
                                label={
                                    option.label
                                }
                                count={getStatusCount(
                                    option.key,
                                )}
                                active={
                                    statusFilter ===
                                    option.key
                                }
                                onPress={() => {
                                    setStatusFilter(
                                        option.key,
                                    );
                                }}
                            />
                        ),
                    )}
                </ScrollView>

                <View className="mb-2">
                    <Text className="text-base font-semibold text-text">
                        Nội dung cần kiểm duyệt
                    </Text>

                    <Text className="mt-0.5 text-xs text-text-secondary">
                        {
                            filteredItems.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredItems.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy nội dung"
                        description="Không có nội dung phù hợp với bộ lọc hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilter
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {filteredItems.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminModerationListItem
                                    key={
                                        item.moderationId
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index <
                                        filteredItems.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminModerationDetail",
                                            {
                                                moderationId:
                                                    item.moderationId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>
        </AdminLayout>
    );
}

type SummaryCardProps = {
    label: string;
    value: string;

    icon:
    typeof AlertTriangle;
};

function SummaryCard({
    label,
    value,
    icon: Icon,
}: SummaryCardProps) {
    return (
        <View className="flex-1 rounded-xl border border-border bg-white p-3">
            <View className="flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                    <Icon
                        size={16}
                        color="#2F416D"
                    />
                </View>

                <Text className="flex-1 text-[11px] text-text-secondary">
                    {label}
                </Text>
            </View>

            <Text className="mt-2 text-lg font-semibold text-text">
                {value}
            </Text>
        </View>
    );
}

function normalizeText(
    value: string,
) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            "",
        );
}
