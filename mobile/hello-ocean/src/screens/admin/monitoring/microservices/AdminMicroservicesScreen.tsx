import {
    RefreshCw,
    Search,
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

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminServiceStatusSummary from "../../../../components/admin/monitoring/microservices/AdminServiceStatusSummary";

import AdminServiceListItem, {
    type AdminServiceListItemData,
    type AdminServiceStatus,
} from "../../../../components/admin/monitoring/microservices/AdminServiceListItem";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type StatusFilter =
    | "ALL"
    | AdminServiceStatus;

const FILTERS: {
    label: string;
    value: StatusFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "UP",
            value: "UP",
        },
        {
            label: "Degraded",
            value: "DEGRADED",
        },
        {
            label: "Down",
            value: "DOWN",
        },
        {
            label: "Starting",
            value: "STARTING",
        },
        {
            label: "Unknown",
            value: "UNKNOWN",
        },
    ];

const MOCK_SERVICES: AdminServiceListItemData[] =
    [
        {
            serviceName:
                "AUTH-SERVICE",

            displayName:
                "Auth Service",

            status:
                "UP",

            instanceCount:
                1,

            ip:
                "192.168.1.2",

            port:
                8081,

            version:
                "1.0.0",

            lastCheckedAt:
                "10 giây trước",
        },

        {
            serviceName:
                "BOOKING-SERVICE",

            displayName:
                "Booking Service",

            status:
                "UP",

            instanceCount:
                1,

            ip:
                "192.168.1.2",

            port:
                8082,

            version:
                "1.0.0",

            lastCheckedAt:
                "12 giây trước",
        },

        {
            serviceName:
                "PAYMENT-SERVICE",

            displayName:
                "Payment Service",

            status:
                "DEGRADED",

            instanceCount:
                1,

            ip:
                "192.168.1.2",

            port:
                8083,

            version:
                "1.0.0",

            lastCheckedAt:
                "8 giây trước",
        },

        {
            serviceName:
                "PROVIDER-SERVICE",

            displayName:
                "Provider Service",

            status:
                "UP",

            instanceCount:
                1,

            ip:
                "192.168.1.2",

            port:
                8084,

            version:
                "1.0.0",

            lastCheckedAt:
                "11 giây trước",
        },

        {
            serviceName:
                "MAP-SERVICE",

            displayName:
                "Map Service",

            status:
                "UP",

            instanceCount:
                1,

            ip:
                "192.168.1.2",

            port:
                8090,

            version:
                "1.0.0",

            lastCheckedAt:
                "9 giây trước",
        },

        {
            serviceName:
                "CALL-SERVICE",

            displayName:
                "Call Service",

            status:
                "STARTING",

            instanceCount:
                1,

            ip:
                "192.168.1.2",

            port:
                8095,

            version:
                "1.0.0",

            lastCheckedAt:
                "5 giây trước",
        },
    ];

export default function AdminMicroservicesScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedStatus,
        setSelectedStatus,
    ] =
        useState<StatusFilter>(
            "ALL",
        );

    const filteredServices =
        selectedStatus ===
            "ALL"
            ? MOCK_SERVICES
            : MOCK_SERVICES.filter(
                (service) =>
                    service.status ===
                    selectedStatus,
            );

    const upCount =
        MOCK_SERVICES.filter(
            (item) =>
                item.status ===
                "UP",
        ).length;

    const degradedCount =
        MOCK_SERVICES.filter(
            (item) =>
                item.status ===
                "DEGRADED",
        ).length;

    const downCount =
        MOCK_SERVICES.filter(
            (item) =>
                item.status ===
                "DOWN",
        ).length;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Microservice"
                subtitle="Health, instance và tài nguyên"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Trạng thái service
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi trạng thái
                        đăng ký Eureka và
                        health của từng
                        service trong Ocean.
                    </Text>
                </View>

                <View className="mb-6">
                    <AdminServiceStatusSummary
                        total={
                            MOCK_SERVICES.length
                        }
                        up={
                            upCount
                        }
                        degraded={
                            degradedCount
                        }
                        down={
                            downCount
                        }
                    />
                </View>

                {/* Search + Refresh */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm service",
                            );
                        }}
                        className="flex-1 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <Search
                            size={18}
                            color="#64748B"
                        />

                        <Text className="flex-1 text-sm text-text-secondary">
                            Tìm service,
                            instance...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Refresh Eureka + Actuator",
                            );
                        }}
                        className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                    >
                        <RefreshCw
                            size={19}
                            color="#587C8D"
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
                    {FILTERS.map(
                        (filter) => {
                            const active =
                                selectedStatus ===
                                filter.value;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        setSelectedStatus(
                                            filter.value,
                                        );
                                    }}
                                    className={`rounded-xl border px-4 py-2 ${active
                                        ? "border-[#587C8D] bg-[#587C8D]"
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

                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        {
                            filteredServices.length
                        }{" "}
                        service
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Eureka + Actuator
                    </Text>
                </View>

                {filteredServices.map(
                    (service) => (
                        <AdminServiceListItem
                            key={
                                service.serviceName
                            }
                            service={
                                service
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            service.serviceName,
                                    },
                                );
                            }}
                        />
                    ),
                )}
            </AdminScreenContainer>
        </AdminLayout>
    );
}
