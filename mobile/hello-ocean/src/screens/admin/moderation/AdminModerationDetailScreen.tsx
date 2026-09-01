import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ArrowUpRight,
} from "lucide-react-native";
import {
    useMemo,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminModerationActions from "../../../components/admin/moderation/AdminModerationActions";
import AdminModerationContent from "../../../components/admin/moderation/AdminModerationContent";
import AdminModerationSummary from "../../../components/admin/moderation/AdminModerationSummary";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminModerationItem,
} from "../../../types/admin/moderation";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminModerationDetail"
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

            reason:
                "Đánh giá được nhà cung cấp báo cáo là có nội dung công kích.",

            detectedKeywords: [],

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
    ];

export default function AdminModerationDetailScreen({
    navigation,
    route,
}: Props) {
    const item =
        useMemo(() => {
            return (
                mockModerations.find(
                    (entry) =>
                        entry.moderationId ===
                        route.params
                            .moderationId,
                ) ?? null
            );
        }, [
            route.params
                .moderationId,
        ]);

    if (!item) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết kiểm duyệt"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <View className="flex-1 items-center justify-center bg-background px-5">
                    <Text className="text-base font-semibold text-text">
                        Không tìm thấy nội dung kiểm duyệt
                    </Text>
                </View>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết kiểm duyệt"
                subtitle={`#${item.moderationId}`}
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
            >
                <AdminModerationSummary
                    item={item}
                />

                <View className="mt-2">
                    <AdminModerationContent
                        item={item}
                    />
                </View>

                {/* Liên kết */}
                {(item.providerId ||
                    item.userId) && (
                        <View className="mt-2 rounded-xl border border-border bg-white p-3">
                            <Text className="text-sm font-semibold text-text">
                                Đối tượng liên quan
                            </Text>

                            {!!item.providerId && (
                                <Pressable
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminProviderDetail",
                                            {
                                                providerId:
                                                    item.providerId!,
                                            },
                                        );
                                    }}
                                    className="mt-2 flex-row items-center gap-2 rounded-xl bg-background px-3 py-3 active:bg-cream"
                                >
                                    <View className="flex-1">
                                        <Text className="text-[10px] text-text-secondary">
                                            Nhà cung cấp
                                        </Text>

                                        <Text className="mt-0.5 text-sm font-medium text-primary">
                                            {item.providerName ??
                                                `Provider #${item.providerId}`}
                                        </Text>
                                    </View>

                                    <ArrowUpRight
                                        size={18}
                                        color="#2F416D"
                                    />
                                </Pressable>
                            )}

                            {!!item.userId && (
                                <Pressable
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminUserDetail",
                                            {
                                                userId:
                                                    item.userId!,
                                            },
                                        );
                                    }}
                                    className="mt-2 flex-row items-center gap-2 rounded-xl bg-background px-3 py-3 active:bg-cream"
                                >
                                    <View className="flex-1">
                                        <Text className="text-[10px] text-text-secondary">
                                            Người dùng
                                        </Text>

                                        <Text className="mt-0.5 text-sm font-medium text-primary">
                                            {item.userName ??
                                                `User #${item.userId}`}
                                        </Text>
                                    </View>

                                    <ArrowUpRight
                                        size={18}
                                        color="#2F416D"
                                    />
                                </Pressable>
                            )}
                        </View>
                    )}

                <View className="mt-2">
                    <AdminModerationActions
                        item={item}
                        onApprove={() => {
                            console.log(
                                "Cho phép:",
                                item.moderationId,
                            );
                        }}
                        onNeedReview={() => {
                            console.log(
                                "Cần xem lại:",
                                item.moderationId,
                            );
                        }}
                        onBlock={() => {
                            console.log(
                                "Chặn nội dung:",
                                item.moderationId,
                            );
                        }}
                    />
                </View>
            </ScrollView>
        </AdminLayout>
    );
}
