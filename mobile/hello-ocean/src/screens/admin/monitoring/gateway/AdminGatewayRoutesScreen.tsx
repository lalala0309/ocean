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
    useMemo,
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

import AdminGatewayRouteItem, {
    type GatewayRouteItemData,
    type GatewayRouteStatus,
} from "../../../../components/admin/monitoring/gateway/AdminGatewayRouteItem";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type RouteFilter =
    | "ALL"
    | GatewayRouteStatus;

const FILTERS: {
    label: string;
    value: RouteFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Healthy",
            value: "HEALTHY",
        },
        {
            label: "Degraded",
            value: "DEGRADED",
        },
        {
            label: "Down",
            value: "DOWN",
        },
    ];

const ROUTES: GatewayRouteItemData[] = [
    {
        id: "payment-service",
        path: "/api/payments/**",
        targetService: "PAYMENT-SERVICE",
        status: "DEGRADED",
        requestsPerMinute: "1.842",
        errorRate: "2,8%",
        p95: "420 ms",
    },
    {
        id: "auth-service",
        path: "/api/auth/**, /api/users/**",
        targetService: "AUTH-SERVICE",
        status: "HEALTHY",
        requestsPerMinute: "2.421",
        errorRate: "0,7%",
        p95: "178 ms",
    },
    {
        id: "booking-service",
        path: "/api/bookings/**",
        targetService: "BOOKING-SERVICE",
        status: "HEALTHY",
        requestsPerMinute: "1.986",
        errorRate: "0,9%",
        p95: "214 ms",
    },
    {
        id: "provider-service",
        path: "/api/providers/**",
        targetService: "PROVIDER-SERVICE",
        status: "HEALTHY",
        requestsPerMinute: "1.120",
        errorRate: "0,6%",
        p95: "190 ms",
    },
    {
        id: "call-service",
        path: "/api/calls/**",
        targetService: "CALL-SERVICE",
        status: "HEALTHY",
        requestsPerMinute: "624",
        errorRate: "0,4%",
        p95: "165 ms",
    },
    {
        id: "map-service",
        path: "/api/maps/**",
        targetService: "MAP-SERVICE",
        status: "HEALTHY",
        requestsPerMinute: "786",
        errorRate: "0,5%",
        p95: "172 ms",
    },
];

export default function AdminGatewayRoutesScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedFilter,
        setSelectedFilter,
    ] =
        useState<RouteFilter>(
            "ALL",
        );

    const filteredRoutes =
        useMemo(() => {
            if (
                selectedFilter ===
                "ALL"
            ) {
                return ROUTES;
            }

            return ROUTES.filter(
                (route) =>
                    route.status ===
                    selectedFilter,
            );
        }, [
            selectedFilter,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Gateway Routes"
                subtitle="Danh sách route đang được quản lý"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xl font-bold text-text">
                                Tất cả route
                            </Text>

                            <Text className="mt-2 text-sm leading-5 text-text-secondary">
                                Theo dõi route,
                                target service,
                                lưu lượng và
                                chất lượng xử lý
                                tại Gateway.
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Refresh routes",
                                );
                            }}
                            className="h-10 w-10 items-center justify-center rounded-lg border border-border bg-white active:bg-cream"
                        >
                            <RefreshCw
                                size={17}
                                color="#587C8D"
                            />
                        </Pressable>
                    </View>
                </View>

                {/* Search */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Search gateway route",
                        );
                    }}
                    className="mb-4 flex-row items-center gap-3 rounded-lg border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Search
                        size={18}
                        color="#64748B"
                    />

                    <Text className="flex-1 text-sm text-text-secondary">
                        Tìm route, path,
                        target service...
                    </Text>
                </Pressable>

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
                                selectedFilter ===
                                filter.value;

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
                                    className={`rounded-lg border px-4 py-2 ${active
                                        ? "border-[#587C8D] bg-[#587C8D]"
                                        : "border-border bg-white"
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-semibold ${active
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

                <View className="mb-3 flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-text">
                        {
                            filteredRoutes.length
                        }{" "}
                        route
                    </Text>

                    <Text className="text-[11px] text-text-secondary">
                        Gateway runtime
                    </Text>
                </View>

                <View className="mb-6 overflow-hidden rounded-xl border border-border bg-white">
                    {filteredRoutes.map(
                        (route) => (
                            <AdminGatewayRouteItem
                                key={
                                    route.id
                                }
                                route={
                                    route
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminGatewayRouteDetail",
                                        {
                                            routeId:
                                                route.id,
                                        },
                                    );
                                }}
                            />
                        ),
                    )}
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
