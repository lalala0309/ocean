import type { RouteProp } from "@react-navigation/native";
import {
    Activity,
    ArrowUpRight,
    Gauge,
    Server,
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
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminTrafficConsumerItem from "../../../../components/admin/monitoring/traffic/AdminTrafficConsumerItem";
import AdminTrafficMetricCard from "../../../../components/admin/monitoring/traffic/AdminTrafficMetricCard";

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
        "AdminApiTrafficDetail"
    >;

type ApiTrafficDetail = {
    id: string;

    method:
    | "GET"
    | "POST"
    | "PUT"
    | "DELETE";

    endpoint: string;

    service: string;

    gatewayRouteId: string;

    totalRequests: string;

    throughput: string;

    avgLatency: string;

    p95: string;

    p99: string;

    errorRate: string;

    status2xx: string;

    status4xx: string;

    status5xx: string;

    recentTraces: {
        traceId: string;
        status:
        | "SUCCESS"
        | "SLOW"
        | "ERROR";
        latency: string;
        time: string;
    }[];
};

const API_DETAILS: Record<
    string,
    ApiTrafficDetail
> = {
    "api-01": {
        id:
            "api-01",

        method:
            "POST",

        endpoint:
            "/api/auth/login",

        service:
            "AUTH-SERVICE",

        gatewayRouteId:
            "auth-service",

        totalRequests:
            "28.421",

        throughput:
            "19,7 req/s",

        avgLatency:
            "82 ms",

        p95:
            "178 ms",

        p99:
            "286 ms",

        errorRate:
            "1,2%",

        status2xx:
            "98,1%",

        status4xx:
            "1,7%",

        status5xx:
            "0,2%",

        recentTraces: [
            {
                traceId:
                    "8af21c91d3",

                status:
                    "SUCCESS",

                latency:
                    "74 ms",

                time:
                    "2 phút trước",
            },

            {
                traceId:
                    "22bd0a38ce",

                status:
                    "SLOW",

                latency:
                    "214 ms",

                time:
                    "7 phút trước",
            },
        ],
    },

    "api-02": {
        id:
            "api-02",

        method:
            "GET",

        endpoint:
            "/api/bookings/**",

        service:
            "BOOKING-SERVICE",

        gatewayRouteId:
            "booking-service",

        totalRequests:
            "21.806",

        throughput:
            "15,1 req/s",

        avgLatency:
            "104 ms",

        p95:
            "214 ms",

        p99:
            "378 ms",

        errorRate:
            "0,9%",

        status2xx:
            "99,0%",

        status4xx:
            "0,7%",

        status5xx:
            "0,3%",

        recentTraces: [
            {
                traceId:
                    "77ca9152f1",

                status:
                    "SUCCESS",

                latency:
                    "96 ms",

                time:
                    "1 phút trước",
            },
        ],
    },

    "api-03": {
        id:
            "api-03",

        method:
            "POST",

        endpoint:
            "/api/payments/**",

        service:
            "PAYMENT-SERVICE",

        gatewayRouteId:
            "payment-service",

        totalRequests:
            "17.921",

        throughput:
            "12,4 req/s",

        avgLatency:
            "168 ms",

        p95:
            "420 ms",

        p99:
            "810 ms",

        errorRate:
            "2,8%",

        status2xx:
            "97,2%",

        status4xx:
            "1,4%",

        status5xx:
            "1,4%",

        recentTraces: [
            {
                traceId:
                    "9cd842a101",

                status:
                    "SLOW",

                latency:
                    "624 ms",

                time:
                    "3 phút trước",
            },

            {
                traceId:
                    "10fe332cd8",

                status:
                    "ERROR",

                latency:
                    "5,01 s",

                time:
                    "9 phút trước",
            },
        ],
    },
};

export default function AdminApiTrafficDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        apiId,
    } = route.params;

    const api =
        API_DETAILS[
        apiId
        ];

    if (!api) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết API"
                    subtitle={
                        apiId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy dữ liệu API
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết API"
                subtitle={
                    api.service
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* API identity */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-center gap-2">
                        <MethodBadge
                            method={
                                api.method
                            }
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm font-semibold text-text"
                        >
                            {
                                api.endpoint
                            }
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminGatewayRouteDetail",
                                {
                                    routeId:
                                        api.gatewayRouteId,
                                },
                            );
                        }}
                        className="mt-4 flex-row items-center gap-3 rounded-lg bg-background px-3 py-3 active:bg-cream"
                    >
                        <Server
                            size={16}
                            color="#587C8D"
                        />

                        <View className="flex-1">
                            <Text className="text-xs font-semibold text-text">
                                {
                                    api.service
                                }
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                Gateway route ·{" "}
                                {
                                    api.gatewayRouteId
                                }
                            </Text>
                        </View>

                        <ArrowUpRight
                            size={15}
                            color="#64748B"
                        />
                    </Pressable>
                </View>

                {/* Metrics */}
                <AdminSection
                    title="Hiệu năng API"
                    description="Chỉ số của endpoint trong khoảng thời gian đã chọn"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="Tổng request"
                                value={
                                    api.totalRequests
                                }
                                icon={
                                    Activity
                                }
                            />

                            <AdminTrafficMetricCard
                                title="Throughput"
                                value={
                                    api.throughput
                                }
                                icon={
                                    Gauge
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="Avg latency"
                                value={
                                    api.avgLatency
                                }
                                icon={
                                    Timer
                                }
                            />

                            <AdminTrafficMetricCard
                                title="Error rate"
                                value={
                                    api.errorRate
                                }
                                icon={
                                    TriangleAlert
                                }
                                valueClassName={
                                    api.errorRate ===
                                        "2,8%"
                                        ? "text-danger"
                                        : "text-text"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="p95"
                                value={
                                    api.p95
                                }
                            />

                            <AdminTrafficMetricCard
                                title="p99"
                                value={
                                    api.p99
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* HTTP */}
                <AdminSection
                    title="HTTP Status"
                    description="Phân bổ response của endpoint"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <StatusRow
                            label="2xx"
                            value={
                                api.status2xx
                            }
                            valueClassName="text-success"
                        />

                        <StatusRow
                            label="4xx"
                            value={
                                api.status4xx
                            }
                            valueClassName="text-[#587C8D]"
                        />

                        <StatusRow
                            label="5xx"
                            value={
                                api.status5xx
                            }
                            valueClassName="text-danger"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Top IP */}
                <AdminSection
                    title="Top IP"
                    description="Nguồn gọi endpoint nhiều nhất"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficConsumerItem
                            rank={1}
                            title="113.161.82.***"
                            requests="4.821"
                            percentage="26,9%"
                        />

                        <AdminTrafficConsumerItem
                            rank={2}
                            title="14.241.***.***"
                            requests="3.208"
                            percentage="17,9%"
                        />

                        <AdminTrafficConsumerItem
                            rank={3}
                            title="171.244.***.***"
                            requests="2.441"
                            percentage="13,6%"
                        />
                    </View>
                </AdminSection>

                {/* Top accounts */}
                <AdminSection
                    title="Top tài khoản"
                    description="Định danh đã được ẩn/băm"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficConsumerItem
                            rank={1}
                            title="usr_31bc••••"
                            subtitle="PROVIDER"
                            requests="1.482"
                            percentage="8,2%"
                        />

                        <AdminTrafficConsumerItem
                            rank={2}
                            title="usr_9f2a••••"
                            subtitle="CUSTOMER"
                            requests="1.108"
                            percentage="6,1%"
                        />
                    </View>
                </AdminSection>

                {/* Client */}
                <AdminSection
                    title="Nguồn truy cập"
                    description="Client sử dụng endpoint"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <DistributionRow
                            label="Mobile"
                            value="68%"
                        />

                        <DistributionRow
                            label="Web"
                            value="32%"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Recent traces */}
                <AdminSection
                    title="Trace gần đây"
                    description="Request mẫu giúp truy vết xử lý"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {api.recentTraces.map(
                            (
                                trace,
                                index,
                            ) => (
                                <TraceRow
                                    key={
                                        trace.traceId
                                    }
                                    traceId={
                                        trace.traceId
                                    }
                                    status={
                                        trace.status
                                    }
                                    latency={
                                        trace.latency
                                    }
                                    time={
                                        trace.time
                                    }
                                    showDivider={
                                        index !==
                                        api.recentTraces.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminTraceDetail",
                                            {
                                                traceId:
                                                    trace.traceId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Anomaly */}
                <AdminSection
                    title="Bất thường"
                    description="Sự kiện đáng chú ý của endpoint"
                >
                    <View className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                        <View className="flex-row items-center gap-2">
                            <TriangleAlert
                                size={16}
                                color="#D97706"
                            />

                            <Text className="text-sm font-semibold text-amber-800">
                                Latency spike
                            </Text>
                        </View>

                        <Text className="mt-2 text-xs leading-5 text-amber-800">
                            p95 tăng từ 214 ms
                            lên {api.p95} trong
                            khoảng thời gian gần
                            nhất.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function MethodBadge({
    method,
}: {
    method:
    ApiTrafficDetail["method"];
}) {
    return (
        <View className="rounded bg-sky px-2 py-1">
            <Text className="text-[9px] font-bold text-primary">
                {method}
            </Text>
        </View>
    );
}

function StatusRow({
    label,
    value,
    valueClassName,
    showDivider = true,
}: {
    label: string;

    value: string;

    valueClassName: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center justify-between px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-sm font-medium text-text">
                {label}
            </Text>

            <Text
                className={`text-sm font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

function DistributionRow({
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
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between">
                <Text className="text-xs font-medium text-text">
                    {label}
                </Text>

                <Text className="text-sm font-semibold text-[#587C8D]">
                    {value}
                </Text>
            </View>

            <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky">
                <View
                    className="h-full rounded-full bg-[#587C8D]"
                    style={{
                        width:
                            value,
                    }}
                />
            </View>
        </View>
    );
}

function TraceRow({
    traceId,
    status,
    latency,
    time,
    showDivider,
    onPress,
}: {
    traceId: string;

    status:
    | "SUCCESS"
    | "SLOW"
    | "ERROR";

    latency: string;

    time: string;

    showDivider: boolean;

    onPress: () => void;
}) {
    const statusClass =
        status ===
            "SUCCESS"
            ? "text-success"
            : status ===
                "ERROR"
                ? "text-danger"
                : "text-amber-700";

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-xs font-semibold text-text">
                    {traceId}
                </Text>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    {latency} · {time}
                </Text>
            </View>

            <Text
                className={`text-[9px] font-bold ${statusClass}`}
            >
                {status}
            </Text>
        </Pressable>
    );
}
