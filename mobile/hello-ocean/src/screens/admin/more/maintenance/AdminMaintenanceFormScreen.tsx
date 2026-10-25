import type { RouteProp } from "@react-navigation/native";
import {
    useState,
} from "react";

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

import AdminMaintenanceScopeSelector, {
    type MaintenanceScope,
} from "../../../../components/admin/more/maintenance/AdminMaintenanceScopeSelector";

import AdminMaintenanceServiceItem, {
    type MaintenanceServiceData,
} from "../../../../components/admin/more/maintenance/AdminMaintenanceServiceItem";

import AdminMaintenanceFormField from "../../../../components/admin/more/maintenance/AdminMaintenanceFormField";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type FormRoute =
    RouteProp<
        AdminStackParamList,
        "AdminMaintenanceForm"
    >;

const SERVICES: MaintenanceServiceData[] = [
    {
        id: "auth-service",
        name: "AUTH-SERVICE",
        state: "UP",
    },
    {
        id: "booking-service",
        name: "BOOKING-SERVICE",
        state: "UP",
    },
    {
        id: "payment-service",
        name: "PAYMENT-SERVICE",
        state: "DEGRADED",
    },
    {
        id: "provider-service",
        name: "PROVIDER-SERVICE",
        state: "UP",
    },
    {
        id: "service-service",
        name: "SERVICE-SERVICE",
        state: "UP",
    },
    {
        id: "map-service",
        name: "MAP-SERVICE",
        state: "UP",
    },
];

export default function AdminMaintenanceFormScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<FormRoute>();

    const immediate =
        route.params?.immediate ??
        false;

    const [
        title,
        setTitle,
    ] = useState("");

    const [
        message,
        setMessage,
    ] = useState("");

    const [
        scope,
        setScope,
    ] =
        useState<MaintenanceScope>(
            "SELECTED_SERVICES",
        );

    const [
        selectedIds,
        setSelectedIds,
    ] =
        useState<string[]>([]);

    const [
        startAt,
        setStartAt,
    ] = useState("");

    const [
        endAt,
        setEndAt,
    ] = useState("");

    const toggleService = (
        id: string,
    ) => {
        setSelectedIds(
            (current) =>
                current.includes(id)
                    ? current.filter(
                        (value) =>
                            value !== id,
                    )
                    : [
                        ...current,
                        id,
                    ],
        );
    };

    const handleSubmit =
        () => {
            if (!title.trim()) {
                Alert.alert(
                    "Thiếu tiêu đề",
                    "Vui lòng nhập tên đợt bảo trì.",
                );

                return;
            }

            if (
                scope ===
                "SELECTED_SERVICES" &&
                selectedIds.length ===
                0
            ) {
                Alert.alert(
                    "Chưa chọn service",
                    "Vui lòng chọn ít nhất một service.",
                );

                return;
            }

            if (
                !immediate &&
                (!startAt.trim() ||
                    !endAt.trim())
            ) {
                Alert.alert(
                    "Thiếu thời gian",
                    "Vui lòng nhập thời gian bắt đầu và kết thúc.",
                );

                return;
            }

            Alert.alert(
                immediate
                    ? "Bắt đầu bảo trì"
                    : "Lên lịch bảo trì",
                immediate
                    ? "Kích hoạt chế độ bảo trì ngay bây giờ?"
                    : "Xác nhận lưu lịch bảo trì?",
                [
                    {
                        text: "Hủy",
                        style: "cancel",
                    },
                    {
                        text: "Xác nhận",

                        onPress: () => {
                            console.log(
                                "MAINTENANCE:",
                                {
                                    immediate,
                                    title,
                                    message,
                                    scope,
                                    selectedIds,
                                    startAt,
                                    endAt,
                                },
                            );

                            navigation.goBack();
                        },
                    },
                ],
            );
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title={
                    immediate
                        ? "Bảo trì ngay"
                        : "Tạo lịch bảo trì"
                }
                subtitle="Cấu hình phạm vi và thời gian"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Thông tin"
                >
                    <View className="gap-4">
                        <AdminMaintenanceFormField
                            label="Tiêu đề"
                            required
                            value={title}
                            placeholder="Ví dụ: Nâng cấp Payment Service"
                            onChangeText={
                                setTitle
                            }
                        />

                        <AdminMaintenanceFormField
                            label="Thông báo người dùng"
                            value={message}
                            multiline
                            placeholder="Mô tả ảnh hưởng trong thời gian bảo trì..."
                            onChangeText={
                                setMessage
                            }
                            helper="Nội dung này có thể được hiển thị cho người dùng khi chức năng tạm thời không khả dụng."
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Phạm vi"
                >
                    <AdminMaintenanceScopeSelector
                        value={scope}
                        onChange={
                            setScope
                        }
                    />
                </AdminSection>

                {scope ===
                    "SELECTED_SERVICES" ? (
                    <AdminSection
                        title="Service"
                        description={`${selectedIds.length} service đã chọn`}
                    >
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            {SERVICES.map(
                                (
                                    service,
                                ) => (
                                    <AdminMaintenanceServiceItem
                                        key={
                                            service.id
                                        }
                                        item={
                                            service
                                        }
                                        selected={selectedIds.includes(
                                            service.id,
                                        )}
                                        onPress={() => {
                                            toggleService(
                                                service.id,
                                            );
                                        }}
                                    />
                                ),
                            )}
                        </View>
                    </AdminSection>
                ) : null}

                {!immediate ? (
                    <AdminSection
                        title="Thời gian"
                        description="Cửa sổ maintenance"
                    >
                        <View className="gap-4">
                            <AdminMaintenanceFormField
                                label="Bắt đầu"
                                required
                                value={
                                    startAt
                                }
                                placeholder="17/08/2026 01:00"
                                onChangeText={
                                    setStartAt
                                }
                            />

                            <AdminMaintenanceFormField
                                label="Kết thúc"
                                required
                                value={
                                    endAt
                                }
                                placeholder="17/08/2026 02:00"
                                onChangeText={
                                    setEndAt
                                }
                            />
                        </View>
                    </AdminSection>
                ) : null}

                <AdminSection
                    title="Xác nhận"
                >
                    <Pressable
                        onPress={
                            handleSubmit
                        }
                        className="items-center rounded-xl bg-primary px-4 py-3.5 active:opacity-80"
                    >
                        <Text className="text-sm font-semibold text-white">
                            {immediate
                                ? "Bắt đầu bảo trì"
                                : "Lưu lịch bảo trì"}
                        </Text>
                    </Pressable>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
