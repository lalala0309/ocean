import {
    useMemo,
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    Plus,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminSystemNotificationItem, {
    type SystemNotificationItemData,
} from "../../../../components/admin/more/system-notifications/AdminSystemNotificationItem";

import AdminSystemNotificationFilter, {
    type SystemNotificationFilter,
} from "../../../../components/admin/more/system-notifications/AdminSystemNotificationFilter";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const NOTIFICATIONS: SystemNotificationItemData[] = [
    {
        id: "notification-01",

        title:
            "Bảo trì hệ thống Ocean",

        preview:
            "Ocean sẽ tiến hành bảo trì một số dịch vụ trong khoảng thời gian từ 01:00 đến 02:00.",

        status: "SCHEDULED",

        audience: "ALL",

        audienceLabel:
            "Tất cả",

        timeLabel:
            "16/08 · 01:00",

        recipientCount:
            12795,
    },

    {
        id: "notification-02",

        title:
            "Cập nhật chính sách hoàn tiền",

        preview:
            "Chính sách hoàn tiền mới đã được áp dụng cho các booking được tạo từ hôm nay.",

        status: "SENT",

        audience: "USER",

        audienceLabel:
            "Người dùng",

        timeLabel:
            "15/08 · 14:20",

        recipientCount:
            12542,
    },

    {
        id: "notification-03",

        title:
            "Hướng dẫn cập nhật hồ sơ nhà cung cấp",

        preview:
            "Nhà cung cấp vui lòng cập nhật đầy đủ hồ sơ và thông tin dịch vụ.",

        status: "DRAFT",

        audience: "PROVIDER",

        audienceLabel:
            "Nhà cung cấp",

        timeLabel:
            "Chỉnh sửa 30 phút trước",
    },

    {
        id: "notification-04",

        title:
            "Thông báo thay đổi thời gian bảo trì",

        preview:
            "Lịch bảo trì dự kiến trước đó đã được hủy.",

        status: "CANCELLED",

        audience: "ALL",

        audienceLabel:
            "Tất cả",

        timeLabel:
            "14/08 · 22:10",
    },
];

export default function AdminSystemNotificationsScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        filter,
        setFilter,
    ] =
        useState<SystemNotificationFilter>(
            "ALL",
        );

    const filtered =
        useMemo(() => {
            if (
                filter === "ALL"
            ) {
                return NOTIFICATIONS;
            }

            return NOTIFICATIONS.filter(
                (item) =>
                    item.status ===
                    filter,
            );
        }, [
            filter,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Thông báo hệ thống"
                subtitle="Quản lý thông báo gửi từ Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
                rightContent={
                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminSystemNotificationForm",
                                {},
                            );
                        }}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-primary"
                    >
                        <Plus
                            size={19}
                            color="#FFFFFF"
                        />
                    </Pressable>
                }
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Tổng quan"
                    description="Trạng thái thông báo hiện tại"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <View className="flex-row">
                            <Summary
                                title="Bản nháp"
                                value="1"
                            />

                            <Summary
                                title="Đã lên lịch"
                                value="1"
                            />

                            <Summary
                                title="Đã gửi"
                                value="1"
                            />

                            <Summary
                                title="Đã hủy"
                                value="1"
                                showDivider={
                                    false
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bộ lọc"
                >
                    <AdminSystemNotificationFilter
                        value={
                            filter
                        }
                        onChange={
                            setFilter
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Danh sách thông báo"
                    description={`${filtered.length} thông báo`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filtered.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminSystemNotificationItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        filtered.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminSystemNotificationDetail",
                                            {
                                                notificationId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function Summary({
    title,
    value,
    showDivider = true,
}: {
    title: string;

    value: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 items-center px-2 py-4 ${showDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-lg font-semibold text-text">
                {value}
            </Text>

            <Text className="mt-1 text-center text-[9px] text-text-secondary">
                {title}
            </Text>
        </View>
    );
}
