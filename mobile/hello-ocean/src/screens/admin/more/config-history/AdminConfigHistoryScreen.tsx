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
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminConfigHistoryFilter, {
    type ConfigHistoryFilterValue,
} from "../../../../components/admin/more/config-history/AdminConfigHistoryFilter";

import AdminConfigHistoryItem, {
    type ConfigHistoryData,
} from "../../../../components/admin/more/config-history/AdminConfigHistoryItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const HISTORY: ConfigHistoryData[] = [
    {
        id: "config-history-001",

        version: 7,

        module: "PAYMENT",

        moduleLabel:
            "Thanh toán",

        title:
            "Cập nhật điều kiện COD",

        description:
            "Thay đổi ngưỡng điểm uy tín tối thiểu để sử dụng COD.",

        changedBy:
            "Administrator",

        changedAt:
            "18/08/2026 · 00:52",

        status:
            "CURRENT",
    },

    {
        id: "config-history-002",

        version: 6,

        module: "PAYMENT",

        moduleLabel:
            "Thanh toán",

        title:
            "Cập nhật Payment Timeout",

        description:
            "Thời gian chờ thanh toán được điều chỉnh từ 10 lên 15 phút.",

        changedBy:
            "Administrator",

        changedAt:
            "17/08/2026 · 18:42",

        status:
            "SUPERSEDED",
    },

    {
        id: "config-history-003",

        version: 5,

        module:
            "REPUTATION",

        moduleLabel:
            "Uy tín",

        title:
            "Cập nhật luật Provider no-show",

        description:
            "Điểm trừ Provider không xuất hiện được tăng từ 10 lên 15.",

        changedBy:
            "Administrator",

        changedAt:
            "17/08/2026 · 17:22",

        status:
            "SUPERSEDED",
    },

    {
        id: "config-history-004",

        version: 4,

        module:
            "BOOKING",

        moduleLabel:
            "Booking",

        title:
            "Cập nhật thời gian hủy",

        description:
            "Khách hàng phải hủy trước ít nhất 30 phút.",

        changedBy:
            "Administrator",

        changedAt:
            "17/08/2026 · 16:15",

        status:
            "SUPERSEDED",
    },

    {
        id: "config-history-005",

        version: 3,

        module:
            "REFUND",

        moduleLabel:
            "Hoàn tiền",

        title:
            "Khôi phục cấu hình Refund",

        description:
            "Khôi phục cấu hình Refund từ phiên bản trước.",

        changedBy:
            "Administrator",

        changedAt:
            "16/08/2026 · 19:10",

        status:
            "RESTORED",
    },
];

export default function AdminConfigHistoryScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        filter,
        setFilter,
    ] =
        useState<ConfigHistoryFilterValue>(
            "ALL",
        );

    const filtered =
        useMemo(() => {
            if (
                filter === "ALL"
            ) {
                return HISTORY;
            }

            return HISTORY.filter(
                (item) =>
                    item.module ===
                    filter,
            );
        }, [
            filter,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Lịch sử cấu hình"
                subtitle="Phiên bản và thay đổi cấu hình Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Bộ lọc"
                    description="Lọc lịch sử theo nhóm cấu hình"
                >
                    <AdminConfigHistoryFilter
                        value={filter}
                        onChange={
                            setFilter
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Phiên bản"
                    description={`${filtered.length} thay đổi gần đây`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filtered.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminConfigHistoryItem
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
                                            "AdminConfigHistoryDetail",
                                            {
                                                historyId:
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
