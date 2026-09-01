import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminMaintenanceInfoRow from "../../../../components/admin/more/maintenance/AdminMaintenanceInfoRow";
import AdminMaintenanceStatusCard from "../../../../components/admin/more/maintenance/AdminMaintenanceStatusCard";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminMaintenanceScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const hasScheduledMaintenance =
        true;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chế độ bảo trì"
                subtitle="Điều hành trạng thái bảo trì Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Trạng thái hiện tại"
                >
                    <AdminMaintenanceStatusCard
                        state="NORMAL"
                        title="Ocean đang hoạt động bình thường"
                        description="Không có maintenance đang diễn ra."
                        affectedCount={0}
                    />
                </AdminSection>

                {hasScheduledMaintenance ? (
                    <AdminSection
                        title="Lịch bảo trì sắp tới"
                        description="Maintenance đã được lên lịch"
                    >
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            <AdminMaintenanceInfoRow
                                label="Tiêu đề"
                                value="Nâng cấp Payment Service"
                            />

                            <AdminMaintenanceInfoRow
                                label="Bắt đầu"
                                value="17/08/2026 · 01:00"
                            />

                            <AdminMaintenanceInfoRow
                                label="Kết thúc"
                                value="17/08/2026 · 02:00"
                            />

                            <AdminMaintenanceInfoRow
                                label="Phạm vi"
                                value="PAYMENT-SERVICE"
                            />

                            <AdminMaintenanceInfoRow
                                label="Ảnh hưởng"
                                value="Thanh toán có thể tạm thời không khả dụng"
                                warning
                                showDivider={
                                    false
                                }
                            />
                        </View>
                    </AdminSection>
                ) : null}

                <AdminSection
                    title="Thao tác"
                    description="Lên lịch hoặc bắt đầu maintenance"
                >
                    <View className="gap-2">
                        <Pressable
                            onPress={() => {
                                navigation.navigate(
                                    "AdminMaintenanceForm",
                                    {},
                                );
                            }}
                            className="items-center rounded-xl bg-primary px-4 py-3.5 active:opacity-80"
                        >
                            <Text className="text-sm font-semibold text-white">
                                Tạo lịch bảo trì
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                navigation.navigate(
                                    "AdminMaintenanceForm",
                                    {
                                        immediate:
                                            true,
                                    },
                                );
                            }}
                            className="items-center rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <Text className="text-sm font-medium text-primary">
                                Bắt đầu bảo trì ngay
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Lịch sử"
                >
                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminMaintenanceHistory",
                            );
                        }}
                        className="rounded-2xl border border-border bg-white px-4 py-4 active:bg-cream"
                    >
                        <Text className="text-sm font-medium text-text">
                            Xem lịch sử bảo trì
                        </Text>

                        <Text className="mt-1 text-[10px] text-text-secondary">
                            Các lần bảo trì đã hoàn tất hoặc bị hủy.
                        </Text>
                    </Pressable>
                </AdminSection>

                <AdminSection
                    title="Lưu ý vận hành"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[10px] leading-5 text-text-secondary">
                            Bật maintenance không đồng
                            nghĩa với việc tắt container
                            hoặc service. Gateway và
                            backend cần kiểm tra trạng
                            thái maintenance để từ chối
                            hoặc giới hạn request phù hợp.
                            Mọi thay đổi cần ghi Audit Log.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
