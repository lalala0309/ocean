import type { RouteProp } from "@react-navigation/native";
import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminSystemNotificationStatusBadge, {
    type SystemNotificationStatus,
} from "../../../../components/admin/more/system-notifications/AdminSystemNotificationStatusBadge";

import AdminSystemNotificationInfoRow from "../../../../components/admin/more/system-notifications/AdminSystemNotificationInfoRow";

import type {
    SystemNotificationAudience,
} from "../../../../components/admin/more/system-notifications/AdminSystemNotificationItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminSystemNotificationDetail"
    >;

type NotificationDetail = {
    id: string;

    title: string;

    content: string;

    status:
    SystemNotificationStatus;

    audience:
    SystemNotificationAudience;

    audienceLabel: string;

    createdAt: string;

    scheduledAt?: string;

    sentAt?: string;

    recipientCount?: number;

    deliveredCount?: number;

    readCount?: number;
};

const DETAILS: Record<
    string,
    NotificationDetail
> = {
    "notification-01": {
        id: "notification-01",

        title:
            "Bảo trì hệ thống Ocean",

        content:
            "Ocean sẽ tiến hành bảo trì một số dịch vụ trong khoảng thời gian từ 01:00 đến 02:00. Trong thời gian này một số chức năng có thể tạm thời không khả dụng.",

        status:
            "SCHEDULED",

        audience:
            "ALL",

        audienceLabel:
            "Tất cả người dùng",

        createdAt:
            "15/08/2026 22:10",

        scheduledAt:
            "16/08/2026 01:00",

        recipientCount:
            12795,
    },

    "notification-02": {
        id:
            "notification-02",

        title:
            "Cập nhật chính sách hoàn tiền",

        content:
            "Chính sách hoàn tiền mới đã được áp dụng cho các booking được tạo từ hôm nay.",

        status:
            "SENT",

        audience:
            "USER",

        audienceLabel:
            "Người dùng",

        createdAt:
            "15/08/2026 13:30",

        sentAt:
            "15/08/2026 14:20",

        recipientCount:
            12542,

        deliveredCount:
            12480,

        readCount:
            8621,
    },

    "notification-03": {
        id:
            "notification-03",

        title:
            "Hướng dẫn cập nhật hồ sơ nhà cung cấp",

        content:
            "Nhà cung cấp vui lòng cập nhật đầy đủ hồ sơ và thông tin dịch vụ.",

        status:
            "DRAFT",

        audience:
            "PROVIDER",

        audienceLabel:
            "Nhà cung cấp",

        createdAt:
            "15/08/2026 21:50",
    },

    "notification-04": {
        id:
            "notification-04",

        title:
            "Thông báo thay đổi thời gian bảo trì",

        content:
            "Lịch bảo trì dự kiến trước đó đã được hủy.",

        status:
            "CANCELLED",

        audience:
            "ALL",

        audienceLabel:
            "Tất cả",

        createdAt:
            "14/08/2026 21:30",
    },
};

export default function AdminSystemNotificationDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        notificationId,
    } = route.params;

    const item =
        DETAILS[
        notificationId
        ];

    if (!item) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết thông báo"
                    subtitle={
                        notificationId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy thông báo.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết thông báo"
                subtitle={item.id}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text className="flex-1 text-base font-semibold text-text">
                            {item.title}
                        </Text>

                        <AdminSystemNotificationStatusBadge
                            status={
                                item.status
                            }
                        />
                    </View>

                    <Text className="mt-3 text-[11px] leading-5 text-text-secondary">
                        {item.content}
                    </Text>
                </View>

                <AdminSection
                    title="Thông tin gửi"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminSystemNotificationInfoRow
                            label="Đối tượng"
                            value={
                                item.audienceLabel
                            }
                        />

                        <AdminSystemNotificationInfoRow
                            label="Ngày tạo"
                            value={
                                item.createdAt
                            }
                        />

                        {item.scheduledAt ? (
                            <AdminSystemNotificationInfoRow
                                label="Lịch gửi"
                                value={
                                    item.scheduledAt
                                }
                            />
                        ) : null}

                        {item.sentAt ? (
                            <AdminSystemNotificationInfoRow
                                label="Đã gửi"
                                value={
                                    item.sentAt
                                }
                            />
                        ) : null}

                        {item.recipientCount !==
                            undefined ? (
                            <AdminSystemNotificationInfoRow
                                label="Người nhận"
                                value={String(
                                    item.recipientCount,
                                )}
                                showDivider={
                                    false
                                }
                            />
                        ) : null}
                    </View>
                </AdminSection>

                {item.status ===
                    "SENT" ? (
                    <AdminSection
                        title="Hiệu quả gửi"
                    >
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            <AdminSystemNotificationInfoRow
                                label="Delivered"
                                value={String(
                                    item.deliveredCount ??
                                    0,
                                )}
                            />

                            <AdminSystemNotificationInfoRow
                                label="Đã đọc"
                                value={String(
                                    item.readCount ??
                                    0,
                                )}
                                showDivider={
                                    false
                                }
                            />
                        </View>
                    </AdminSection>
                ) : null}

                {(item.status ===
                    "DRAFT" ||
                    item.status ===
                    "SCHEDULED") ? (
                    <AdminSection
                        title="Thao tác"
                    >
                        <View className="gap-2">
                            <Pressable
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminSystemNotificationForm",
                                        {
                                            notificationId:
                                                item.id,
                                        },
                                    );
                                }}
                                className="items-center rounded-xl bg-primary px-4 py-3.5"
                            >
                                <Text className="text-sm font-semibold text-white">
                                    Chỉnh sửa thông báo
                                </Text>
                            </Pressable>

                            {item.status ===
                                "SCHEDULED" ? (
                                <Pressable
                                    onPress={() => {
                                        Alert.alert(
                                            "Hủy lịch gửi",
                                            "Bạn có chắc muốn hủy lịch gửi thông báo này?",
                                        );
                                    }}
                                    className="items-center rounded-xl border border-danger/30 bg-red-50 px-4 py-3.5"
                                >
                                    <Text className="text-sm font-medium text-danger">
                                        Hủy lịch gửi
                                    </Text>
                                </Pressable>
                            ) : null}
                        </View>
                    </AdminSection>
                ) : null}
            </AdminScreenContainer>
        </AdminLayout>
    );
}
