import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminMaintenanceHistoryItem, {
    type MaintenanceHistoryData,
} from "../../../../components/admin/more/maintenance/AdminMaintenanceHistoryItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const HISTORY: MaintenanceHistoryData[] = [
    {
        id: "maintenance-01",

        title:
            "Nâng cấp Auth Service",

        scope:
            "AUTH-SERVICE",

        startedAt:
            "10/08/2026 · 02:00",

        duration:
            "42 phút",

        status:
            "COMPLETED",

        adminName:
            "Administrator",
    },

    {
        id:
            "maintenance-02",

        title:
            "Bảo trì Payment Service",

        scope:
            "PAYMENT-SERVICE",

        startedAt:
            "03/08/2026 · 01:30",

        duration:
            "58 phút",

        status:
            "COMPLETED",

        adminName:
            "Administrator",
    },

    {
        id:
            "maintenance-03",

        title:
            "Maintenance toàn hệ thống",

        scope:
            "Toàn hệ thống",

        startedAt:
            "28/07/2026 · 01:00",

        duration:
            "Đã hủy trước khi bắt đầu",

        status:
            "CANCELLED",

        adminName:
            "Administrator",
    },
];

export default function AdminMaintenanceHistoryScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Lịch sử bảo trì"
                subtitle="Các đợt maintenance trước đây"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Lịch sử"
                    description={`${HISTORY.length} đợt gần nhất`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {HISTORY.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminMaintenanceHistoryItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        HISTORY.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Audit"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[10px] leading-5 text-text-secondary">
                            Khi nối backend thật,
                            mỗi lần lên lịch, bắt đầu,
                            kết thúc hoặc hủy
                            maintenance phải lưu Admin
                            ID, phạm vi, thời gian,
                            lý do và trạng thái thực
                            thi.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
