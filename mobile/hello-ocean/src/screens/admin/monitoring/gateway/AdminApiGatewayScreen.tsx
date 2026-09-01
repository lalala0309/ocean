import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    ChevronRight,
    Gauge,
    RefreshCw,
    Route,
    ShieldCheck,
    Timer,
    TriangleAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminGatewayMetricCard from "../../../../components/admin/monitoring/gateway/AdminGatewayMetricCard";

import AdminGatewayRouteItem, {
    type GatewayRouteItemData,
} from "../../../../components/admin/monitoring/gateway/AdminGatewayRouteItem";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

/* =========================
   MOCK ROUTES
========================= */

const ROUTES: GatewayRouteItemData[] = [
    {
        id:
            "payment-service",

        path:
            "/api/payments/**",

        targetService:
            "PAYMENT-SERVICE",

        status:
            "DEGRADED",

        requestsPerMinute:
            "1.842",

        errorRate:
            "2,8%",

        p95:
            "420 ms",
    },

    {
        id:
            "auth-service",

        path:
            "/api/auth/**, /api/users/**",

        targetService:
            "AUTH-SERVICE",

        status:
            "HEALTHY",

        requestsPerMinute:
            "2.421",

        errorRate:
            "0,7%",

        p95:
            "178 ms",
    },

    {
        id:
            "booking-service",

        path:
            "/api/bookings/**",

        targetService:
            "BOOKING-SERVICE",

        status:
            "HEALTHY",

        requestsPerMinute:
            "1.986",

        errorRate:
            "0,9%",

        p95:
            "214 ms",
    },
];

/* =========================
   SCREEN
========================= */

export default function AdminApiGatewayScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="API Gateway"
                subtitle="Lưu lượng, chất lượng và bảo vệ API"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Heading */}
                <View className="mb-5">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xl font-bold text-text">
                                Gateway Monitoring
                            </Text>

                            <Text className="mt-2 text-sm leading-5 text-text-secondary">
                                Theo dõi trạng
                                thái Gateway,
                                lưu lượng,
                                chất lượng và
                                các cơ chế bảo
                                vệ API.
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Refresh gateway",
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

                {/* Gateway status */}
                <View className="mb-5 overflow-hidden rounded-xl border border-border bg-white">
                    <View className="flex-row items-center gap-3 px-4 py-4">
                        <View className="h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
                            <Route
                                size={19}
                                color="#059669"
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-center gap-2">
                                <Text className="text-sm font-semibold text-text">
                                    API Gateway
                                </Text>

                                <View className="rounded-md bg-emerald-50 px-2 py-1">
                                    <Text className="text-[9px] font-bold text-success">
                                        UP
                                    </Text>
                                </View>
                            </View>

                            <Text className="mt-1 text-xs text-text-secondary">
                                Spring Cloud
                                Gateway
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row border-t border-border">
                        <GatewayStatusValue
                            label="Route"
                            value="12"
                            showDivider
                        />

                        <GatewayStatusValue
                            label="Healthy"
                            value="11"
                            valueClassName="text-success"
                            showDivider
                        />

                        <GatewayStatusValue
                            label="Degraded"
                            value="1"
                            valueClassName="text-[#587C8D]"
                        />
                    </View>

                    <View className="border-t border-border px-4 py-3">
                        <Text className="text-[10px] text-text-secondary">
                            Kiểm tra gần
                            nhất · 8 giây
                            trước
                        </Text>
                    </View>
                </View>

                {/* Metrics */}
                <AdminSection
                    title="Chỉ số vận hành"
                    description="Tổng hợp trong 5 phút gần nhất"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Request/phút"
                                value="8.420"
                                note="+6,4% so với 5 phút trước"
                                icon={
                                    Activity
                                }
                            />

                            <AdminGatewayMetricCard
                                title="Tỷ lệ lỗi"
                                value="1,8%"
                                note="Tổng 4xx + 5xx"
                                icon={
                                    TriangleAlert
                                }
                                valueClassName="text-[#587C8D]"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Response TB"
                                value="146 ms"
                                note="Toàn bộ route"
                                icon={
                                    Timer
                                }
                            />

                            <AdminGatewayMetricCard
                                title="p95"
                                value="420 ms"
                                note="95% request thấp hơn mức này"
                                icon={
                                    Gauge
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Monitoring groups */}
                <AdminSection
                    title="Giám sát API"
                    description="Ba nhóm dữ liệu chính của Gateway"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <GatewayMenuItem
                            icon={
                                Activity
                            }
                            title="Lưu lượng truy cập"
                            description="Theo thời gian, route, nguồn và vai trò"
                            value="8.420 req/phút"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiTraffic",
                                );
                            }}
                        />

                        <GatewayMenuItem
                            icon={
                                Gauge
                            }
                            title="Chất lượng API"
                            description="HTTP status, latency, timeout và circuit breaker"
                            value="2xx 98,2%"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiQuality",
                                );
                            }}
                        />

                        <GatewayMenuItem
                            icon={
                                ShieldCheck
                            }
                            title="Điều khiển bảo vệ"
                            description="Rate limit, IP, whitelist và blacklist"
                            value="3 rule active"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminGatewayProtection",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Routes */}
                <AdminSection
                    title="Route cần theo dõi"
                    description="Route có lưu lượng lớn hoặc chỉ số bất thường"
                    actionLabel="Tất cả route"
                    onPressAction={() => {
                        navigation.navigate(
                            "AdminGatewayRoutes",
                        );
                    }}
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {ROUTES.map(
                            (
                                route,
                            ) => (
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
                </AdminSection>

                {/* Warning */}
                <View className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <View className="flex-row items-center gap-2">
                        <TriangleAlert
                            size={17}
                            color="#D97706"
                        />

                        <Text className="text-sm font-semibold text-amber-800">
                            Cảnh báo chất lượng
                        </Text>
                    </View>

                    <Text className="mt-3 text-xs leading-5 text-amber-800">
                        payment-service
                        đang ở trạng thái
                        DEGRADED.
                    </Text>

                    <View className="mt-3 border-t border-amber-200 pt-3">
                        <GatewayWarningRow
                            label="p95"
                            value="420 ms"
                        />

                        <GatewayWarningRow
                            label="Error rate"
                            value="2,8%"
                        />

                        <GatewayWarningRow
                            label="Route"
                            value="/api/payments/**"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   STATUS VALUE
========================= */

function GatewayStatusValue({
    label,
    value,
    valueClassName = "text-text",
    showDivider = false,
}: {
    label: string;

    value: string;

    valueClassName?: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-3 py-3 ${showDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-[10px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-1 text-base font-bold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

/* =========================
   MENU ITEM
========================= */

function GatewayMenuItem({
    icon: Icon,
    title,
    description,
    value,
    showDivider = true,
    onPress,
}: {
    icon: LucideIcon;

    title: string;

    description: string;

    value?: string;

    showDivider?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-semibold text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>

                {value && (
                    <Text className="mt-1 text-[11px] font-semibold text-[#587C8D]">
                        {value}
                    </Text>
                )}
            </View>

            <ChevronRight
                size={17}
                color="#64748B"
            />
        </Pressable>
    );
}

/* =========================
   WARNING
========================= */

function GatewayWarningRow({
    label,
    value,
    showDivider = true,
}: {
    label: string;

    value: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center justify-between py-2 ${showDivider
                ? "border-b border-amber-200"
                : ""
                }`}
        >
            <Text className="text-[11px] text-amber-800">
                {label}
            </Text>

            <Text className="text-[11px] font-semibold text-amber-900">
                {value}
            </Text>
        </View>
    );
}
