import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    ArrowUpRight,
    FileText,
    Gauge,
    GitBranch,
    Network,
    Radar,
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

import AdminTopologyMetricCard from "../../../../components/admin/monitoring/topology/AdminTopologyMetricCard";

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
        "AdminTopologyConnectionDetail"
    >;

type ConnectionStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

type RelatedTrace = {
    traceId: string;

    status:
    | "SUCCESS"
    | "SLOW"
    | "ERROR"
    | "TIMEOUT";

    latency: string;

    time: string;
};

type RelatedAnomaly = {
    anomalyId: string;

    title: string;

    severity:
    | "WARNING"
    | "CRITICAL";

    time: string;
};

type TopologyConnectionDetail = {
    id: string;

    source: string;

    destination: string;

    sourceNodeId: string;

    destinationNodeId: string;

    protocol: string;

    status:
    ConnectionStatus;

    requestRate: string;

    errorRate: string;

    avgLatency: string;

    p95: string;

    p99: string;

    timeoutRate: string;

    retryRate: string;

    routeId?: string;

    apiId?: string;

    traces:
    RelatedTrace[];

    anomalies:
    RelatedAnomaly[];
};

const CONNECTION_DETAILS: Record<
    string,
    TopologyConnectionDetail
> = {
    "conn-booking-payment": {
        id:
            "conn-booking-payment",

        source:
            "BOOKING-SERVICE",

        destination:
            "PAYMENT-SERVICE",

        sourceNodeId:
            "booking-service",

        destinationNodeId:
            "payment-service",

        protocol:
            "HTTP",

        status:
            "DEGRADED",

        requestRate:
            "162 req/s",

        errorRate:
            "2,8%",

        avgLatency:
            "168 ms",

        p95:
            "420 ms",

        p99:
            "810 ms",

        timeoutRate:
            "0,6%",

        retryRate:
            "1,2%",

        routeId:
            "payment-service",

        apiId:
            "api-03",

        traces: [
            {
                traceId:
                    "9cd842a101",

                status:
                    "SLOW",

                latency:
                    "624 ms",

                time:
                    "2 phút trước",
            },

            {
                traceId:
                    "10fe332cd8",

                status:
                    "ERROR",

                latency:
                    "5,01 s",

                time:
                    "6 phút trước",
            },
        ],

        anomalies: [
            {
                anomalyId:
                    "anomaly-01",

                title:
                    "Traffic spike · payment-service",

                severity:
                    "CRITICAL",

                time:
                    "3 phút trước",
            },

            {
                anomalyId:
                    "anomaly-02",

                title:
                    "Latency tăng · /api/payments/**",

                severity:
                    "WARNING",

                time:
                    "12 phút trước",
            },
        ],
    },

    "conn-payment-mysql": {
        id:
            "conn-payment-mysql",

        source:
            "PAYMENT-SERVICE",

        destination:
            "MySQL payment_db",

        sourceNodeId:
            "payment-service",

        destinationNodeId:
            "payment-mysql",

        protocol:
            "DATABASE",

        status:
            "DEGRADED",

        requestRate:
            "148 op/s",

        errorRate:
            "0,8%",

        avgLatency:
            "84 ms",

        p95:
            "210 ms",

        p99:
            "388 ms",

        timeoutRate:
            "0,2%",

        retryRate:
            "0,4%",

        apiId:
            "api-03",

        traces: [
            {
                traceId:
                    "9cd842a101",

                status:
                    "SLOW",

                latency:
                    "624 ms",

                time:
                    "2 phút trước",
            },
        ],

        anomalies: [
            {
                anomalyId:
                    "anomaly-02",

                title:
                    "Latency tăng · /api/payments/**",

                severity:
                    "WARNING",

                time:
                    "12 phút trước",
            },
        ],
    },

    "conn-payment-redis": {
        id:
            "conn-payment-redis",

        source:
            "PAYMENT-SERVICE",

        destination:
            "Redis",

        sourceNodeId:
            "payment-service",

        destinationNodeId:
            "redis",

        protocol:
            "REDIS",

        status:
            "UP",

        requestRate:
            "486 op/s",

        errorRate:
            "0,1%",

        avgLatency:
            "8 ms",

        p95:
            "26 ms",

        p99:
            "48 ms",

        timeoutRate:
            "0,0%",

        retryRate:
            "0,1%",

        apiId:
            "api-03",

        traces: [
            {
                traceId:
                    "9cd842a101",

                status:
                    "SLOW",

                latency:
                    "624 ms",

                time:
                    "2 phút trước",
            },
        ],

        anomalies:
            [],
    },

    "conn-gateway-auth": {
        id:
            "conn-gateway-auth",

        source:
            "API-GATEWAY",

        destination:
            "AUTH-SERVICE",

        sourceNodeId:
            "api-gateway",

        destinationNodeId:
            "auth-service",

        protocol:
            "HTTP",

        status:
            "UP",

        requestRate:
            "284 req/s",

        errorRate:
            "1,2%",

        avgLatency:
            "82 ms",

        p95:
            "178 ms",

        p99:
            "286 ms",

        timeoutRate:
            "0,1%",

        retryRate:
            "0,2%",

        routeId:
            "auth-service",

        apiId:
            "api-01",

        traces:
            [],

        anomalies:
            [],
    },

    "conn-gateway-booking": {
        id:
            "conn-gateway-booking",

        source:
            "API-GATEWAY",

        destination:
            "BOOKING-SERVICE",

        sourceNodeId:
            "api-gateway",

        destinationNodeId:
            "booking-service",

        protocol:
            "HTTP",

        status:
            "UP",

        requestRate:
            "216 req/s",

        errorRate:
            "0,9%",

        avgLatency:
            "104 ms",

        p95:
            "214 ms",

        p99:
            "378 ms",

        timeoutRate:
            "0,1%",

        retryRate:
            "0,3%",

        routeId:
            "booking-service",

        apiId:
            "api-02",

        traces: [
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

            {
                traceId:
                    "61ab9042df",

                status:
                    "TIMEOUT",

                latency:
                    "5,00 s",

                time:
                    "9 phút trước",
            },
        ],

        anomalies: [
            {
                anomalyId:
                    "anomaly-03",

                title:
                    "5xx tăng · booking-service",

                severity:
                    "WARNING",

                time:
                    "28 phút trước",
            },
        ],
    },

    "conn-payment-external": {
        id:
            "conn-payment-external",

        source:
            "PAYMENT-SERVICE",

        destination:
            "External Payment",

        sourceNodeId:
            "payment-service",

        destinationNodeId:
            "external-payment",

        protocol:
            "EXTERNAL",

        status:
            "UP",

        requestRate:
            "38 req/s",

        errorRate:
            "0,3%",

        avgLatency:
            "286 ms",

        p95:
            "480 ms",

        p99:
            "742 ms",

        timeoutRate:
            "0,2%",

        retryRate:
            "0,5%",

        apiId:
            "api-03",

        traces:
            [],

        anomalies:
            [],
    },
};

export default function AdminTopologyConnectionDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        connectionId,
    } = route.params;

    const connection =
        CONNECTION_DETAILS[
        connectionId
        ];

    if (!connection) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết kết nối"
                    subtitle={
                        connectionId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy kết nối.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết kết nối"
                subtitle={`${connection.source} → ${connection.destination}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <ConnectionSummary
                    connection={
                        connection
                    }
                />

                <AdminSection
                    title="Hiệu năng kết nối"
                    description="Chỉ số của traffic giữa hai thành phần"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTopologyMetricCard
                                title="Request rate"
                                value={
                                    connection.requestRate
                                }
                                icon={
                                    Activity
                                }
                            />

                            <AdminTopologyMetricCard
                                title="Error rate"
                                value={
                                    connection.errorRate
                                }
                                icon={
                                    TriangleAlert
                                }
                                valueClassName={
                                    connection.status ===
                                        "DOWN"
                                        ? "text-danger"
                                        : connection.status ===
                                            "DEGRADED"
                                            ? "text-amber-700"
                                            : "text-text"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTopologyMetricCard
                                title="Avg latency"
                                value={
                                    connection.avgLatency
                                }
                                icon={
                                    Timer
                                }
                            />

                            <AdminTopologyMetricCard
                                title="p95"
                                value={
                                    connection.p95
                                }
                                icon={
                                    Gauge
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTopologyMetricCard
                                title="p99"
                                value={
                                    connection.p99
                                }
                                icon={
                                    Network
                                }
                            />

                            <AdminTopologyMetricCard
                                title="Timeout"
                                value={
                                    connection.timeoutRate
                                }
                                icon={
                                    TriangleAlert
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Thông tin kết nối"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Connection ID"
                            value={
                                connection.id
                            }
                        />

                        <InfoRow
                            label="Protocol"
                            value={
                                connection.protocol
                            }
                        />

                        <InfoRow
                            label="Status"
                            value={
                                connection.status
                            }
                        />

                        <InfoRow
                            label="Retry rate"
                            value={
                                connection.retryRate
                            }
                        />

                        <InfoRow
                            label="Timeout rate"
                            value={
                                connection.timeoutRate
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Hai đầu kết nối"
                    description="Mở trực tiếp node nguồn và node đích"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <EndpointRow
                            label="Source"
                            value={
                                connection.source
                            }
                            icon={
                                Server
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminTopologyNodeDetail",
                                    {
                                        nodeId:
                                            connection.sourceNodeId,
                                    },
                                );
                            }}
                        />

                        <EndpointRow
                            label="Destination"
                            value={
                                connection.destination
                            }
                            icon={
                                GitBranch
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminTopologyNodeDetail",
                                    {
                                        nodeId:
                                            connection.destinationNodeId,
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Trace liên quan"
                    description="Request gần đây đi qua connection này"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {connection.traces.length >
                            0 ? (
                            connection.traces.map(
                                (
                                    trace,
                                    index,
                                ) => (
                                    <TraceRow
                                        key={
                                            trace.traceId
                                        }
                                        trace={
                                            trace
                                        }
                                        showDivider={
                                            index !==
                                            connection.traces.length -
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
                            )
                        ) : (
                            <EmptyRow
                                text="Chưa có trace đáng chú ý."
                            />
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bất thường liên quan"
                    description="Spike hoặc lỗi phát hiện trên luồng này"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {connection.anomalies.length >
                            0 ? (
                            connection.anomalies.map(
                                (
                                    anomaly,
                                    index,
                                ) => (
                                    <AnomalyRow
                                        key={
                                            anomaly.anomalyId
                                        }
                                        anomaly={
                                            anomaly
                                        }
                                        showDivider={
                                            index !==
                                            connection.anomalies.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminApiTrafficAnomalyDetail",
                                                {
                                                    anomalyId:
                                                        anomaly.anomalyId,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <EmptyRow
                                text="Không phát hiện bất thường."
                            />
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Phân tích liên quan"
                    description="Mở các module giám sát liên quan"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {connection.routeId && (
                            <RelatedRow
                                icon={
                                    Network
                                }
                                title="Gateway Route"
                                description={
                                    connection.routeId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminGatewayRouteDetail",
                                        {
                                            routeId:
                                                connection.routeId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {connection.apiId && (
                            <RelatedRow
                                icon={
                                    Activity
                                }
                                title="API Traffic"
                                description="Hiệu năng API liên quan"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminApiTrafficDetail",
                                        {
                                            apiId:
                                                connection.apiId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <RelatedRow
                            icon={
                                Radar
                            }
                            title="Distributed Tracing"
                            description="Tìm trace đi qua kết nối này"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminTracing",
                                );
                            }}
                        />

                        <RelatedRow
                            icon={
                                FileText
                            }
                            title="Application Logs"
                            description="Đối chiếu lỗi và thời điểm request"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                console.log(
                                    "Open logs for connection:",
                                    connection.id,
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function ConnectionSummary({
    connection,
}: {
    connection:
    TopologyConnectionDetail;
}) {
    const config =
        getStatusConfig(
            connection.status,
        );

    return (
        <View className="mb-5 rounded-lg border border-border bg-white p-4">
            <View className="flex-row items-start gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                    <Network
                        size={18}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-sm font-bold text-text">
                                {
                                    connection.source
                                }
                            </Text>

                            <Text className="my-1 text-[10px] font-semibold text-[#587C8D]">
                                ↓{" "}
                                {
                                    connection.destination
                                }
                            </Text>

                            <Text className="text-[9px] text-text-secondary">
                                {
                                    connection.protocol
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[9px] font-bold ${config.text}`}
                            >
                                {
                                    connection.status
                                }
                            </Text>
                        </View>
                    </View>
                </View>
            </View>
        </View>
    );
}

function InfoRow({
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
            className={`flex-row items-start justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="max-w-[68%] text-right text-xs font-semibold text-text">
                {value}
            </Text>
        </View>
    );
}

function EndpointRow({
    label,
    value,
    icon: Icon,
    showDivider = true,
    onPress,
}: {
    label: string;

    value: string;

    icon:
    LucideIcon;

    showDivider?: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                <Icon
                    size={16}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[9px] text-text-secondary">
                    {label}
                </Text>

                <Text className="mt-1 text-xs font-semibold text-text">
                    {value}
                </Text>
            </View>

            <ArrowUpRight
                size={15}
                color="#64748B"
            />
        </Pressable>
    );
}

function TraceRow({
    trace,
    showDivider,
    onPress,
}: {
    trace:
    RelatedTrace;

    showDivider: boolean;

    onPress: () => void;
}) {
    const className =
        trace.status ===
            "SUCCESS"
            ? "text-success"
            : trace.status ===
                "SLOW"
                ? "text-amber-700"
                : "text-danger";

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
                    {
                        trace.traceId
                    }
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {
                        trace.latency
                    }{" "}
                    ·{" "}
                    {
                        trace.time
                    }
                </Text>
            </View>

            <Text
                className={`text-[9px] font-bold ${className}`}
            >
                {
                    trace.status
                }
            </Text>
        </Pressable>
    );
}

function AnomalyRow({
    anomaly,
    showDivider,
    onPress,
}: {
    anomaly:
    RelatedAnomaly;

    showDivider: boolean;

    onPress: () => void;
}) {
    const critical =
        anomaly.severity ===
        "CRITICAL";

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-start gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View
                className={`h-8 w-8 items-center justify-center rounded-md ${critical
                    ? "bg-red-50"
                    : "bg-amber-50"
                    }`}
            >
                <TriangleAlert
                    size={14}
                    color={
                        critical
                            ? "#DC2626"
                            : "#D97706"
                    }
                />
            </View>

            <View className="flex-1">
                <Text className="text-xs font-semibold text-text">
                    {
                        anomaly.title
                    }
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {
                        anomaly.time
                    }
                </Text>
            </View>

            <Text
                className={`text-[8px] font-bold ${critical
                    ? "text-danger"
                    : "text-amber-700"
                    }`}
            >
                {
                    anomaly.severity
                }
            </Text>
        </Pressable>
    );
}

function RelatedRow({
    icon: Icon,
    title,
    description,
    showDivider = true,
    onPress,
}: {
    icon:
    LucideIcon;

    title: string;

    description: string;

    showDivider?: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                <Icon
                    size={16}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-semibold text-text">
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-[10px] text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            <ArrowUpRight
                size={15}
                color="#64748B"
            />
        </Pressable>
    );
}

function EmptyRow({
    text,
}: {
    text: string;
}) {
    return (
        <View className="px-4 py-6">
            <Text className="text-center text-xs text-text-secondary">
                {text}
            </Text>
        </View>
    );
}

function getStatusConfig(
    status:
        ConnectionStatus,
) {
    switch (status) {
        case "UP":
            return {
                container:
                    "bg-emerald-50",

                text:
                    "text-success",
            };

        case "DEGRADED":
            return {
                container:
                    "bg-amber-50",

                text:
                    "text-amber-700",
            };

        case "DOWN":
            return {
                container:
                    "bg-red-50",

                text:
                    "text-danger",
            };
    }
}
