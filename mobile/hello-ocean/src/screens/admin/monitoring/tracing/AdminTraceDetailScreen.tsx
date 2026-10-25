import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    FileText,
    Gauge,
    Network,
    Server,
    Timer,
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

import AdminTraceMetricCard from "../../../../components/admin/monitoring/tracing/AdminTraceMetricCard";

import AdminTraceTimeline from "../../../../components/admin/monitoring/tracing/AdminTraceTimeline";

import type {
    AdminTraceSpanData,
} from "../../../../components/admin/monitoring/tracing/AdminTraceSpanItem";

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
        "AdminTraceDetail"
    >;

type TraceStatus =
    | "SUCCESS"
    | "SLOW"
    | "ERROR"
    | "TIMEOUT";

type TraceMethod =
    | "GET"
    | "POST"
    | "PUT"
    | "DELETE";

type TraceDetail = {
    traceId: string;

    method:
    TraceMethod;

    endpoint: string;

    routeId: string;

    status:
    TraceStatus;

    duration: string;

    spanCount: number;

    serviceCount: number;

    bookingId?: string;

    paymentId?: string;

    userId?: string;

    startedAt: string;

    completedAt: string;

    clientType: string;

    sourceIp: string;

    spans:
    AdminTraceSpanData[];
};

const TRACE_DETAILS: Record<
    string,
    TraceDetail
> = {
    "9cd842a101": {
        traceId:
            "9cd842a101",

        method:
            "POST",

        endpoint:
            "/api/payments/**",

        routeId:
            "payment-service",

        status:
            "SLOW",

        duration:
            "624 ms",

        spanCount:
            7,

        serviceCount:
            4,

        paymentId:
            "PAY-20260811-0018",

        userId:
            "usr_31bc••••",

        startedAt:
            "20:31:04.218",

        completedAt:
            "20:31:04.842",

        clientType:
            "Mobile",

        sourceIp:
            "113.161.82.***",

        spans: [
            {
                spanId:
                    "spn-gw-01",

                name:
                    "API Gateway",

                source:
                    "CLIENT",

                destination:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "SUCCESS",

                operation:
                    "POST /api/payments/**",

                startOffset:
                    "0 ms",

                duration:
                    "18 ms",

                durationMs:
                    18,

                percentage:
                    "2,9%",

                retryCount:
                    0,

                timeout:
                    false,
            },

            {
                spanId:
                    "spn-pay-01",

                parentSpanId:
                    "spn-gw-01",

                name:
                    "PAYMENT-SERVICE",

                source:
                    "API-GATEWAY",

                destination:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "SLOW",

                operation:
                    "POST /internal/payments",

                startOffset:
                    "18 ms",

                duration:
                    "420 ms",

                durationMs:
                    420,

                percentage:
                    "67,3%",

                retryCount:
                    1,

                timeout:
                    false,

                children: [
                    {
                        spanId:
                            "spn-db-01",

                        parentSpanId:
                            "spn-pay-01",

                        name:
                            "MySQL payment_db",

                        source:
                            "PAYMENT-SERVICE",

                        destination:
                            "MYSQL",

                        type:
                            "DATABASE",

                        status:
                            "SLOW",

                        operation:
                            "SELECT payment + UPDATE",

                        startOffset:
                            "84 ms",

                        duration:
                            "210 ms",

                        durationMs:
                            210,

                        percentage:
                            "33,7%",

                        retryCount:
                            0,

                        timeout:
                            false,
                    },

                    {
                        spanId:
                            "spn-redis-01",

                        parentSpanId:
                            "spn-pay-01",

                        name:
                            "Redis",

                        source:
                            "PAYMENT-SERVICE",

                        destination:
                            "REDIS",

                        type:
                            "CACHE",

                        status:
                            "SUCCESS",

                        operation:
                            "GET payment-session",

                        startOffset:
                            "302 ms",

                        duration:
                            "26 ms",

                        durationMs:
                            26,

                        percentage:
                            "4,2%",

                        retryCount:
                            0,

                        timeout:
                            false,
                    },
                ],
            },

            {
                spanId:
                    "spn-notify-01",

                parentSpanId:
                    "spn-pay-01",

                name:
                    "NOTIFICATION-SERVICE",

                source:
                    "PAYMENT-SERVICE",

                destination:
                    "NOTIFICATION-SERVICE",

                type:
                    "SERVICE",

                status:
                    "SUCCESS",

                operation:
                    "POST /internal/notifications",

                startOffset:
                    "438 ms",

                duration:
                    "74 ms",

                durationMs:
                    74,

                percentage:
                    "11,9%",

                retryCount:
                    0,

                timeout:
                    false,
            },
        ],
    },

    "10fe332cd8": {
        traceId:
            "10fe332cd8",

        method:
            "POST",

        endpoint:
            "/api/payments/**",

        routeId:
            "payment-service",

        status:
            "ERROR",

        duration:
            "5,01 s",

        spanCount:
            8,

        serviceCount:
            4,

        paymentId:
            "PAY-20260811-0019",

        userId:
            "usr_9f2a••••",

        startedAt:
            "20:27:18.401",

        completedAt:
            "20:27:23.411",

        clientType:
            "Web",

        sourceIp:
            "14.241.***.***",

        spans: [
            {
                spanId:
                    "spn-gw-02",

                name:
                    "API Gateway",

                source:
                    "CLIENT",

                destination:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "SUCCESS",

                operation:
                    "POST /api/payments/**",

                startOffset:
                    "0 ms",

                duration:
                    "21 ms",

                durationMs:
                    21,

                percentage:
                    "0,4%",

                retryCount:
                    0,

                timeout:
                    false,
            },

            {
                spanId:
                    "spn-pay-02",

                parentSpanId:
                    "spn-gw-02",

                name:
                    "PAYMENT-SERVICE",

                source:
                    "API-GATEWAY",

                destination:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "TIMEOUT",

                operation:
                    "POST /internal/payments",

                startOffset:
                    "21 ms",

                duration:
                    "5,00 s",

                durationMs:
                    5000,

                percentage:
                    "99,8%",

                retryCount:
                    2,

                timeout:
                    true,

                errorMessage:
                    "Downstream request timeout after 5000 ms",
            },
        ],
    },

    "77ca9152f1": {
        traceId:
            "77ca9152f1",

        method:
            "GET",

        endpoint:
            "/api/bookings/**",

        routeId:
            "booking-service",

        status:
            "SUCCESS",

        duration:
            "96 ms",

        spanCount:
            5,

        serviceCount:
            3,

        bookingId:
            "BKG-20260811-1024",

        userId:
            "usr_8aa1••••",

        startedAt:
            "20:33:02.180",

        completedAt:
            "20:33:02.276",

        clientType:
            "Mobile",

        sourceIp:
            "171.244.***.***",

        spans: [
            {
                spanId:
                    "spn-gw-03",

                name:
                    "API Gateway",

                source:
                    "CLIENT",

                destination:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "SUCCESS",

                operation:
                    "GET /api/bookings/**",

                startOffset:
                    "0 ms",

                duration:
                    "12 ms",

                durationMs:
                    12,

                percentage:
                    "12,5%",

                retryCount:
                    0,

                timeout:
                    false,
            },

            {
                spanId:
                    "spn-booking-01",

                parentSpanId:
                    "spn-gw-03",

                name:
                    "BOOKING-SERVICE",

                source:
                    "API-GATEWAY",

                destination:
                    "BOOKING-SERVICE",

                type:
                    "SERVICE",

                status:
                    "SUCCESS",

                operation:
                    "GET /internal/bookings",

                startOffset:
                    "12 ms",

                duration:
                    "62 ms",

                durationMs:
                    62,

                percentage:
                    "64,6%",

                retryCount:
                    0,

                timeout:
                    false,

                children: [
                    {
                        spanId:
                            "spn-db-03",

                        parentSpanId:
                            "spn-booking-01",

                        name:
                            "MySQL booking_db",

                        source:
                            "BOOKING-SERVICE",

                        destination:
                            "MYSQL",

                        type:
                            "DATABASE",

                        status:
                            "SUCCESS",

                        operation:
                            "SELECT booking",

                        startOffset:
                            "24 ms",

                        duration:
                            "28 ms",

                        durationMs:
                            28,

                        percentage:
                            "29,2%",

                        retryCount:
                            0,

                        timeout:
                            false,
                    },
                ],
            },
        ],
    },

    "61ab9042df": {
        traceId:
            "61ab9042df",

        method:
            "POST",

        endpoint:
            "/api/bookings",

        routeId:
            "booking-service",

        status:
            "TIMEOUT",

        duration:
            "5,00 s",

        spanCount:
            6,

        serviceCount:
            4,

        bookingId:
            "BKG-20260811-1029",

        userId:
            "usr_21fe••••",

        startedAt:
            "20:24:11.003",

        completedAt:
            "20:24:16.003",

        clientType:
            "Mobile",

        sourceIp:
            "113.161.82.***",

        spans: [
            {
                spanId:
                    "spn-gw-04",

                name:
                    "API Gateway",

                source:
                    "CLIENT",

                destination:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "SUCCESS",

                operation:
                    "POST /api/bookings",

                startOffset:
                    "0 ms",

                duration:
                    "17 ms",

                durationMs:
                    17,

                percentage:
                    "0,3%",

                retryCount:
                    0,

                timeout:
                    false,
            },

            {
                spanId:
                    "spn-booking-02",

                parentSpanId:
                    "spn-gw-04",

                name:
                    "BOOKING-SERVICE",

                source:
                    "API-GATEWAY",

                destination:
                    "BOOKING-SERVICE",

                type:
                    "SERVICE",

                status:
                    "SUCCESS",

                operation:
                    "POST /internal/bookings",

                startOffset:
                    "17 ms",

                duration:
                    "126 ms",

                durationMs:
                    126,

                percentage:
                    "2,5%",

                retryCount:
                    0,

                timeout:
                    false,
            },

            {
                spanId:
                    "spn-pay-04",

                parentSpanId:
                    "spn-booking-02",

                name:
                    "PAYMENT-SERVICE",

                source:
                    "BOOKING-SERVICE",

                destination:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "TIMEOUT",

                operation:
                    "POST /internal/payments",

                startOffset:
                    "143 ms",

                duration:
                    "4,85 s",

                durationMs:
                    4850,

                percentage:
                    "97,0%",

                retryCount:
                    1,

                timeout:
                    true,

                errorMessage:
                    "PAYMENT-SERVICE did not respond before timeout",
            },
        ],
    },
};

export default function AdminTraceDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        traceId,
    } = route.params;

    const trace =
        TRACE_DETAILS[
        traceId
        ];

    if (!trace) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết Trace"
                    subtitle={
                        traceId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy trace.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const flatSpans =
        flattenSpans(
            trace.spans,
        );

    const problemSpans =
        flatSpans.filter(
            (span) =>
                span.status !==
                "SUCCESS" ||
                span.retryCount >
                0 ||
                span.timeout,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết Trace"
                subtitle={
                    trace.traceId
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Request summary */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-center gap-2">
                        <MethodBadge
                            method={
                                trace.method
                            }
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm font-semibold text-text"
                        >
                            {
                                trace.endpoint
                            }
                        </Text>

                        <TraceStatusBadge
                            status={
                                trace.status
                            }
                        />
                    </View>

                    <Text className="mt-3 text-[10px] text-text-secondary">
                        Trace ID
                    </Text>

                    <Text
                        selectable
                        className="mt-1 text-xs font-semibold text-[#587C8D]"
                    >
                        {
                            trace.traceId
                        }
                    </Text>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan request"
                    description="Thông tin tổng hợp của toàn bộ trace"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTraceMetricCard
                                title="Duration"
                                value={
                                    trace.duration
                                }
                                icon={
                                    Timer
                                }
                            />

                            <AdminTraceMetricCard
                                title="Span"
                                value={String(
                                    trace.spanCount,
                                )}
                                icon={
                                    Activity
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTraceMetricCard
                                title="Service"
                                value={String(
                                    trace.serviceCount,
                                )}
                                icon={
                                    Server
                                }
                            />

                            <AdminTraceMetricCard
                                title="Trạng thái"
                                value={
                                    trace.status
                                }
                                icon={
                                    Gauge
                                }
                                valueClassName={
                                    getStatusTextClass(
                                        trace.status,
                                    )
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Request context */}
                <AdminSection
                    title="Thông tin request"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Route"
                            value={
                                trace.routeId
                            }
                        />

                        <InfoRow
                            label="Bắt đầu"
                            value={
                                trace.startedAt
                            }
                        />

                        <InfoRow
                            label="Kết thúc"
                            value={
                                trace.completedAt
                            }
                        />

                        <InfoRow
                            label="Client"
                            value={
                                trace.clientType
                            }
                        />

                        <InfoRow
                            label="IP"
                            value={
                                trace.sourceIp
                            }
                        />

                        {trace.bookingId && (
                            <InfoRow
                                label="Booking ID"
                                value={
                                    trace.bookingId
                                }
                            />
                        )}

                        {trace.paymentId && (
                            <InfoRow
                                label="Payment ID"
                                value={
                                    trace.paymentId
                                }
                            />
                        )}

                        <InfoRow
                            label="User"
                            value={
                                trace.userId ??
                                "-"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Timeline */}
                <AdminSection
                    title="Timeline"
                    description="Hành trình request và thời gian từng span"
                >
                    <AdminTraceTimeline
                        spans={
                            trace.spans
                        }
                    />
                </AdminSection>

                {/* Time share */}
                <AdminSection
                    title="Tỷ lệ thời gian"
                    description="Phần thời gian từng span chiếm trong toàn trace"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {flatSpans.map(
                            (
                                span,
                                index,
                            ) => (
                                <TimeShareRow
                                    key={
                                        span.spanId
                                    }
                                    label={
                                        span.name
                                    }
                                    value={
                                        span.percentage
                                    }
                                    duration={
                                        span.duration
                                    }
                                    showDivider={
                                        index !==
                                        flatSpans.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Problems */}
                <AdminSection
                    title="Dấu hiệu bất thường"
                    description="Span chậm, lỗi, timeout hoặc retry"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {problemSpans.length >
                            0 ? (
                            problemSpans.map(
                                (
                                    span,
                                    index,
                                ) => (
                                    <ProblemRow
                                        key={
                                            span.spanId
                                        }
                                        span={
                                            span
                                        }
                                        showDivider={
                                            index !==
                                            problemSpans.length -
                                            1
                                        }
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-6">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không phát hiện span bất thường.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Phân tích liên quan"
                    description="Mở các nguồn dữ liệu liên quan đến trace"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <RelatedRow
                            icon={
                                FileText
                            }
                            title="Application Logs"
                            description={`Lọc log theo traceId ${trace.traceId}`}
                            onPress={() => {
                                console.log(
                                    "Open logs by trace:",
                                    trace.traceId,
                                );
                            }}
                        />

                        <RelatedRow
                            icon={
                                Network
                            }
                            title="Gateway Route"
                            description={
                                trace.routeId
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminGatewayRouteDetail",
                                    {
                                        routeId:
                                            trace.routeId,
                                    },
                                );
                            }}
                        />

                        <RelatedRow
                            icon={
                                Activity
                            }
                            title="API Traffic"
                            description={
                                trace.endpoint
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                const apiId =
                                    getApiIdByEndpoint(
                                        trace.endpoint,
                                    );

                                if (
                                    !apiId
                                ) {
                                    return;
                                }

                                navigation.navigate(
                                    "AdminApiTrafficDetail",
                                    {
                                        apiId,
                                    },
                                );
                            }}
                        />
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
    TraceMethod;
}) {
    return (
        <View className="rounded bg-sky px-2 py-1">
            <Text className="text-[8px] font-bold text-primary">
                {method}
            </Text>
        </View>
    );
}

function TraceStatusBadge({
    status,
}: {
    status:
    TraceStatus;
}) {
    const config =
        getTraceStatusConfig(
            status,
        );

    return (
        <View
            className={`rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[8px] font-bold ${config.text}`}
            >
                {status}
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
                selectable
                className="max-w-[68%] text-right text-xs font-semibold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

function TimeShareRow({
    label,
    duration,
    value,
    showDivider = true,
}: {
    label: string;

    duration: string;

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
            <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-xs font-medium text-text"
                    >
                        {label}
                    </Text>

                    <Text className="mt-1 text-[9px] text-text-secondary">
                        {duration}
                    </Text>
                </View>

                <Text className="text-xs font-semibold text-[#587C8D]">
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

function ProblemRow({
    span,
    showDivider,
}: {
    span:
    AdminTraceSpanData;

    showDivider: boolean;
}) {
    const critical =
        span.status ===
        "ERROR" ||
        span.status ===
        "TIMEOUT";

    return (
        <View
            className={`flex-row items-start gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View
                className={`h-9 w-9 items-center justify-center rounded-md ${critical
                    ? "bg-red-50"
                    : "bg-amber-50"
                    }`}
            >
                <AlertTriangle
                    size={15}
                    color={
                        critical
                            ? "#DC2626"
                            : "#D97706"
                    }
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-start justify-between gap-3">
                    <Text className="flex-1 text-xs font-semibold text-text">
                        {
                            span.name
                        }
                    </Text>

                    <Text
                        className={`text-[9px] font-bold ${critical
                            ? "text-danger"
                            : "text-amber-700"
                            }`}
                    >
                        {
                            span.status
                        }
                    </Text>
                </View>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    {
                        span.operation
                    }
                </Text>

                <View className="mt-2 flex-row flex-wrap gap-x-3 gap-y-1">
                    <Text className="text-[9px] text-text-secondary">
                        Duration{" "}
                        {
                            span.duration
                        }
                    </Text>

                    {span.retryCount >
                        0 && (
                            <Text className="text-[9px] text-amber-700">
                                Retry{" "}
                                {
                                    span.retryCount
                                }
                            </Text>
                        )}

                    {span.timeout && (
                        <Text className="text-[9px] text-danger">
                            Timeout
                        </Text>
                    )}
                </View>

                {span.errorMessage && (
                    <Text className="mt-2 text-[9px] leading-4 text-danger">
                        {
                            span.errorMessage
                        }
                    </Text>
                )}
            </View>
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
                    {
                        description
                    }
                </Text>
            </View>

            <ArrowUpRight
                size={15}
                color="#64748B"
            />
        </Pressable>
    );
}

function flattenSpans(
    spans:
        AdminTraceSpanData[],
): AdminTraceSpanData[] {
    return spans.flatMap(
        (span) => [
            span,

            ...flattenSpans(
                span.children ??
                [],
            ),
        ],
    );
}

function getTraceStatusConfig(
    status:
        TraceStatus,
) {
    if (
        status ===
        "SUCCESS"
    ) {
        return {
            container:
                "bg-emerald-50",

            text:
                "text-success",
        };
    }

    if (
        status ===
        "SLOW"
    ) {
        return {
            container:
                "bg-amber-50",

            text:
                "text-amber-700",
        };
    }

    return {
        container:
            "bg-red-50",

        text:
            "text-danger",
    };
}

function getStatusTextClass(
    status:
        TraceStatus,
) {
    if (
        status ===
        "SUCCESS"
    ) {
        return "text-success";
    }

    if (
        status ===
        "SLOW"
    ) {
        return "text-amber-700";
    }

    return "text-danger";
}

function getApiIdByEndpoint(
    endpoint: string,
) {
    if (
        endpoint.includes(
            "payments",
        )
    ) {
        return "api-03";
    }

    if (
        endpoint.includes(
            "bookings",
        )
    ) {
        return "api-02";
    }

    if (
        endpoint.includes(
            "auth",
        )
    ) {
        return "api-01";
    }

    return null;
}
