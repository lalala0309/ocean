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
        "AdminApiTrafficAnomalyDetail"
    >;

type AnomalyType =
    | "TRAFFIC_SPIKE"
    | "LATENCY_SPIKE"
    | "ERROR_SPIKE";

type AnomalySeverity =
    | "WARNING"
    | "CRITICAL";

type TraceStatus =
    | "SUCCESS"
    | "SLOW"
    | "ERROR";

type AnomalyDetail = {
    id: string;

    type:
    AnomalyType;

    severity:
    AnomalySeverity;

    title: string;

    description: string;

    service: string;

    endpoint: string;

    apiId: string;

    gatewayRouteId: string;

    detectedAt: string;

    startedAt: string;

    duration: string;

    increase: string;

    baselineRequests: string;

    currentRequests: string;

    baselineP95: string;

    currentP95: string;

    baseline5xx: string;

    current5xx: string;

    threshold: string;

    recentTraces: {
        traceId: string;

        status:
        TraceStatus;

        latency: string;

        time: string;
    }[];
};

const ANOMALIES: Record<
    string,
    AnomalyDetail
> = {
    "anomaly-01": {
        id:
            "anomaly-01",

        type:
            "TRAFFIC_SPIKE",

        severity:
            "CRITICAL",

        title:
            "Traffic spike",

        description:
            "Lưu lượng tới PAYMENT-SERVICE tăng mạnh trong khoảng thời gian ngắn và vượt ngưỡng cảnh báo.",

        service:
            "PAYMENT-SERVICE",

        endpoint:
            "/api/payments/**",

        apiId:
            "api-03",

        gatewayRouteId:
            "payment-service",

        detectedAt:
            "3 phút trước",

        startedAt:
            "20:04",

        duration:
            "10 phút",

        increase:
            "+78%",

        baselineRequests:
            "8.400 req/phút",

        currentRequests:
            "14.950 req/phút",

        baselineP95:
            "214 ms",

        currentP95:
            "420 ms",

        baseline5xx:
            "0,4%",

        current5xx:
            "1,8%",

        threshold:
            "12.000 req/phút",

        recentTraces: [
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
    },

    "anomaly-02": {
        id:
            "anomaly-02",

        type:
            "LATENCY_SPIKE",

        severity:
            "WARNING",

        title:
            "Latency tăng",

        description:
            "Độ trễ p95 của endpoint thanh toán tăng vượt baseline gần nhất.",

        service:
            "PAYMENT-SERVICE",

        endpoint:
            "/api/payments/**",

        apiId:
            "api-03",

        gatewayRouteId:
            "payment-service",

        detectedAt:
            "12 phút trước",

        startedAt:
            "19:55",

        duration:
            "18 phút",

        increase:
            "+96%",

        baselineRequests:
            "8.210 req/phút",

        currentRequests:
            "9.840 req/phút",

        baselineP95:
            "214 ms",

        currentP95:
            "420 ms",

        baseline5xx:
            "0,4%",

        current5xx:
            "0,8%",

        threshold:
            "350 ms",

        recentTraces: [
            {
                traceId:
                    "61ab9042df",

                status:
                    "SLOW",

                latency:
                    "491 ms",

                time:
                    "9 phút trước",
            },
        ],
    },

    "anomaly-03": {
        id:
            "anomaly-03",

        type:
            "ERROR_SPIKE",

        severity:
            "WARNING",

        title:
            "5xx tăng",

        description:
            "Tỷ lệ lỗi server của BOOKING-SERVICE tăng cao hơn baseline của 24 giờ.",

        service:
            "BOOKING-SERVICE",

        endpoint:
            "/api/bookings/**",

        apiId:
            "api-02",

        gatewayRouteId:
            "booking-service",

        detectedAt:
            "28 phút trước",

        startedAt:
            "19:31",

        duration:
            "14 phút",

        increase:
            "+180%",

        baselineRequests:
            "6.900 req/phút",

        currentRequests:
            "7.260 req/phút",

        baselineP95:
            "184 ms",

        currentP95:
            "214 ms",

        baseline5xx:
            "0,2%",

        current5xx:
            "0,56%",

        threshold:
            "0,5% 5xx",

        recentTraces: [
            {
                traceId:
                    "77ca9152f1",

                status:
                    "ERROR",

                latency:
                    "892 ms",

                time:
                    "24 phút trước",
            },
        ],
    },
};

export default function AdminApiTrafficAnomalyDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        anomalyId,
    } = route.params;

    const anomaly =
        ANOMALIES[
        anomalyId
        ];

    if (!anomaly) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết bất thường"
                    subtitle={
                        anomalyId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy sự kiện bất thường
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const critical =
        anomaly.severity ===
        "CRITICAL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết bất thường"
                subtitle={
                    anomaly.service
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View
                    className={`mb-5 rounded-lg border p-4 ${critical
                        ? "border-red-200 bg-red-50"
                        : "border-amber-200 bg-amber-50"
                        }`}
                >
                    <View className="flex-row items-start gap-3">
                        <View
                            className={`h-10 w-10 items-center justify-center rounded-lg ${critical
                                ? "bg-red-100"
                                : "bg-amber-100"
                                }`}
                        >
                            <TriangleAlert
                                size={18}
                                color={
                                    critical
                                        ? "#DC2626"
                                        : "#D97706"
                                }
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text
                                        className={`text-base font-bold ${critical
                                            ? "text-red-800"
                                            : "text-amber-800"
                                            }`}
                                    >
                                        {
                                            anomaly.title
                                        }
                                    </Text>

                                    <Text
                                        className={`mt-1 text-xs ${critical
                                            ? "text-red-700"
                                            : "text-amber-700"
                                            }`}
                                    >
                                        {
                                            getAnomalyTypeLabel(
                                                anomaly.type,
                                            )
                                        }
                                    </Text>
                                </View>

                                <View
                                    className={`rounded-md px-2 py-1 ${critical
                                        ? "bg-red-100"
                                        : "bg-amber-100"
                                        }`}
                                >
                                    <Text
                                        className={`text-[9px] font-bold ${critical
                                            ? "text-danger"
                                            : "text-amber-700"
                                            }`}
                                    >
                                        {
                                            anomaly.severity
                                        }
                                    </Text>
                                </View>
                            </View>

                            <Text
                                className={`mt-3 text-xs leading-5 ${critical
                                    ? "text-red-800"
                                    : "text-amber-800"
                                    }`}
                            >
                                {
                                    anomaly.description
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Context */}
                <AdminSection
                    title="Thông tin sự kiện"
                    description="Nguồn và thời điểm phát hiện"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Service"
                            value={
                                anomaly.service
                            }
                        />

                        <InfoRow
                            label="Endpoint"
                            value={
                                anomaly.endpoint
                            }
                        />

                        <InfoRow
                            label="Bắt đầu"
                            value={
                                anomaly.startedAt
                            }
                        />

                        <InfoRow
                            label="Phát hiện"
                            value={
                                anomaly.detectedAt
                            }
                        />

                        <InfoRow
                            label="Kéo dài"
                            value={
                                anomaly.duration
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Main metrics */}
                <AdminSection
                    title="Mức độ thay đổi"
                    description="So sánh với baseline trước khi phát sinh bất thường"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="Mức tăng"
                                value={
                                    anomaly.increase
                                }
                                icon={
                                    Activity
                                }
                                valueClassName={
                                    critical
                                        ? "text-danger"
                                        : "text-amber-700"
                                }
                            />

                            <AdminTrafficMetricCard
                                title="Ngưỡng"
                                value={
                                    anomaly.threshold
                                }
                                icon={
                                    Gauge
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="Request hiện tại"
                                value={
                                    anomaly.currentRequests
                                }
                                note={`Baseline ${anomaly.baselineRequests}`}
                                icon={
                                    Activity
                                }
                            />

                            <AdminTrafficMetricCard
                                title="p95 hiện tại"
                                value={
                                    anomaly.currentP95
                                }
                                note={`Baseline ${anomaly.baselineP95}`}
                                icon={
                                    Timer
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Before / after */}
                <AdminSection
                    title="So sánh trước và sau"
                    description="Chỉ số tại baseline và thời điểm bất thường"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ComparisonHeader />

                        <ComparisonRow
                            label="Request/phút"
                            before={
                                anomaly.baselineRequests
                            }
                            after={
                                anomaly.currentRequests
                            }
                        />

                        <ComparisonRow
                            label="p95"
                            before={
                                anomaly.baselineP95
                            }
                            after={
                                anomaly.currentP95
                            }
                        />

                        <ComparisonRow
                            label="5xx"
                            before={
                                anomaly.baseline5xx
                            }
                            after={
                                anomaly.current5xx
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Links */}
                <AdminSection
                    title="Phân tích liên quan"
                    description="Mở dữ liệu chi tiết để kiểm tra thêm"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <RelatedRow
                            icon={
                                Activity
                            }
                            title="Chi tiết API"
                            description={
                                anomaly.endpoint
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiTrafficDetail",
                                    {
                                        apiId:
                                            anomaly.apiId,
                                    },
                                );
                            }}
                        />

                        <RelatedRow
                            icon={
                                Server
                            }
                            title="Gateway Route"
                            description={
                                anomaly.gatewayRouteId
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminGatewayRouteDetail",
                                    {
                                        routeId:
                                            anomaly.gatewayRouteId,
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Top IP */}
                <AdminSection
                    title="Nguồn góp tải"
                    description="IP có request cao trong thời gian xảy ra bất thường"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficConsumerItem
                            rank={1}
                            title="113.161.82.***"
                            requests="4.821"
                            percentage="32,2%"
                        />

                        <AdminTrafficConsumerItem
                            rank={2}
                            title="14.241.***.***"
                            requests="3.208"
                            percentage="21,4%"
                        />

                        <AdminTrafficConsumerItem
                            rank={3}
                            title="171.244.***.***"
                            requests="2.441"
                            percentage="16,3%"
                        />
                    </View>
                </AdminSection>

                {/* Traces */}
                <AdminSection
                    title="Trace gần thời điểm xảy ra"
                    description="Request mẫu liên quan đến bất thường"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {anomaly.recentTraces.map(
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
                                        anomaly.recentTraces.length -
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
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function ComparisonHeader() {
    return (
        <View className="flex-row border-b border-border bg-background px-4 py-3">
            <Text className="flex-1 text-[10px] font-semibold text-text-secondary">
                Chỉ số
            </Text>

            <Text className="w-24 text-right text-[10px] font-semibold text-text-secondary">
                Baseline
            </Text>

            <Text className="w-24 text-right text-[10px] font-semibold text-text-secondary">
                Hiện tại
            </Text>
        </View>
    );
}

function ComparisonRow({
    label,
    before,
    after,
    showDivider = true,
}: {
    label: string;

    before: string;

    after: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="flex-1 text-xs font-medium text-text">
                {label}
            </Text>

            <Text className="w-24 text-right text-[10px] text-text-secondary">
                {before}
            </Text>

            <Text className="w-24 text-right text-[10px] font-semibold text-[#587C8D]">
                {after}
            </Text>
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

            <Text
                numberOfLines={3}
                className="max-w-[66%] text-right text-xs font-semibold text-text"
            >
                {value}
            </Text>
        </View>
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
    typeof Activity;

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
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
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
    TraceStatus;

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

function getAnomalyTypeLabel(
    type:
        AnomalyType,
) {
    switch (type) {
        case "TRAFFIC_SPIKE":
            return "Traffic spike";

        case "LATENCY_SPIKE":
            return "Latency spike";

        case "ERROR_SPIKE":
            return "Error spike";
    }
}
