import type { RouteProp } from "@react-navigation/native";
import {
    Activity,
    Gauge,
    RefreshCw,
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

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminGatewayMetricCard from "../../../../components/admin/monitoring/gateway/AdminGatewayMetricCard";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminGatewayRouteDetail"
    >;

type RouteStatus =
    | "HEALTHY"
    | "DEGRADED"
    | "DOWN";

type GatewayRouteDetail = {
    id: string;
    status: RouteStatus;

    path: string;
    targetService: string;

    predicates: string[];

    requestsPerMinute: string;
    errorRate: string;

    avgResponse: string;
    p95: string;
    p99: string;

    http2xx: string;
    http4xx: string;
    http5xx: string;

    timeout: string;

    retryEnabled: boolean;
    retryCount: number;

    rateLimit: string;

    circuitBreaker:
    | "CLOSED"
    | "OPEN"
    | "HALF_OPEN";

    lastCheckedAt: string;

    recentErrors: {
        id: string;
        time: string;
        code: string;
        message: string;
    }[];
};

const ROUTES: Record<
    string,
    GatewayRouteDetail
> = {
    "payment-service": {
        id: "payment-service",
        status: "DEGRADED",

        path: "/api/payments/**",
        targetService:
            "PAYMENT-SERVICE",

        predicates: [
            "Path=/api/payments/**",
        ],

        requestsPerMinute:
            "1.842",

        errorRate:
            "2,8%",

        avgResponse:
            "168 ms",

        p95:
            "420 ms",

        p99:
            "810 ms",

        http2xx:
            "97,2%",

        http4xx:
            "1,4%",

        http5xx:
            "1,4%",

        timeout:
            "5000 ms",

        retryEnabled:
            true,

        retryCount:
            2,

        rateLimit:
            "120 request/phút",

        circuitBreaker:
            "HALF_OPEN",

        lastCheckedAt:
            "6 giây trước",

        recentErrors: [
            {
                id:
                    "ERR-001",

                time:
                    "22:14",

                code:
                    "503",

                message:
                    "PAYMENT-SERVICE tạm thời không phản hồi.",
            },

            {
                id:
                    "ERR-002",

                time:
                    "22:08",

                code:
                    "TIMEOUT",

                message:
                    "Request vượt quá timeout 5000 ms.",
            },
        ],
    },

    "auth-service": {
        id:
            "auth-service",

        status:
            "HEALTHY",

        path:
            "/api/auth/**, /api/users/**",

        targetService:
            "AUTH-SERVICE",

        predicates: [
            "Path=/api/auth/**",
            "Path=/api/users/**",
        ],

        requestsPerMinute:
            "2.421",

        errorRate:
            "0,7%",

        avgResponse:
            "82 ms",

        p95:
            "178 ms",

        p99:
            "310 ms",

        http2xx:
            "99,3%",

        http4xx:
            "0,6%",

        http5xx:
            "0,1%",

        timeout:
            "5000 ms",

        retryEnabled:
            false,

        retryCount:
            0,

        rateLimit:
            "20 request/phút · login",

        circuitBreaker:
            "CLOSED",

        lastCheckedAt:
            "5 giây trước",

        recentErrors:
            [],
    },

    "booking-service": {
        id:
            "booking-service",

        status:
            "HEALTHY",

        path:
            "/api/bookings/**",

        targetService:
            "BOOKING-SERVICE",

        predicates: [
            "Path=/api/bookings/**",
        ],

        requestsPerMinute:
            "1.986",

        errorRate:
            "0,9%",

        avgResponse:
            "104 ms",

        p95:
            "214 ms",

        p99:
            "380 ms",

        http2xx:
            "99,1%",

        http4xx:
            "0,7%",

        http5xx:
            "0,2%",

        timeout:
            "5000 ms",

        retryEnabled:
            true,

        retryCount:
            1,

        rateLimit:
            "Không giới hạn riêng",

        circuitBreaker:
            "CLOSED",

        lastCheckedAt:
            "7 giây trước",

        recentErrors:
            [],
    },
};

export default function AdminGatewayRouteDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        routeId,
    } = route.params;

    const gatewayRoute =
        ROUTES[
        routeId
        ];

    if (!gatewayRoute) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết route"
                    subtitle={
                        routeId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-xl border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy route
                        </Text>

                        <Text className="mt-2 text-xs leading-5 text-text-secondary">
                            Chưa có dữ liệu cho
                            route {routeId}.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết route"
                subtitle={
                    gatewayRoute.id
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                            <Gauge
                                size={18}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-base font-bold text-text">
                                        {
                                            gatewayRoute.id
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs text-[#587C8D]">
                                        {
                                            gatewayRoute.path
                                        }
                                    </Text>
                                </View>

                                <RouteStatusBadge
                                    status={
                                        gatewayRoute.status
                                    }
                                />
                            </View>

                            <Text className="mt-3 text-[10px] text-text-secondary">
                                Kiểm tra gần nhất ·{" "}
                                {
                                    gatewayRoute.lastCheckedAt
                                }
                            </Text>
                        </View>
                    </View>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Refresh route:",
                                gatewayRoute.id,
                            );
                        }}
                        className="mt-4 flex-row items-center justify-center gap-2 rounded-lg border border-[#587C8D] bg-white py-3 active:bg-cream"
                    >
                        <RefreshCw
                            size={16}
                            color="#587C8D"
                        />

                        <Text className="text-sm font-semibold text-[#587C8D]">
                            Kiểm tra lại
                        </Text>
                    </Pressable>
                </View>

                {/* Routing */}
                <AdminSection
                    title="Routing"
                    description="Cấu hình điều hướng request"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <InfoRow
                            label="Route ID"
                            value={
                                gatewayRoute.id
                            }
                        />

                        <InfoRow
                            label="Path"
                            value={
                                gatewayRoute.path
                            }
                        />

                        <InfoRow
                            label="Target"
                            value={
                                gatewayRoute.targetService
                            }
                            valueClassName="text-[#587C8D]"
                        />

                        <InfoRow
                            label="Predicate"
                            value={
                                gatewayRoute.predicates.join(
                                    " · ",
                                )
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Target Service */}
                <AdminSection
                    title="Target service"
                    description="Microservice đang nhận request từ route"
                >
                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminServiceHealth",
                                {
                                    serviceName:
                                        gatewayRoute.targetService,
                                },
                            );
                        }}
                        className="flex-row items-center gap-3 rounded-xl border border-border bg-white p-4 active:bg-cream"
                    >
                        <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                            <Server
                                size={16}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-sm font-semibold text-text">
                                {
                                    gatewayRoute.targetService
                                }
                            </Text>

                            <Text className="mt-1 text-[11px] text-text-secondary">
                                Mở health và metrics
                                của service
                            </Text>
                        </View>
                    </Pressable>
                </AdminSection>

                {/* Traffic */}
                <AdminSection
                    title="Traffic & latency"
                    description="Chỉ số vận hành của route"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Request/phút"
                                value={
                                    gatewayRoute.requestsPerMinute
                                }
                                icon={
                                    Activity
                                }
                            />

                            <AdminGatewayMetricCard
                                title="Error rate"
                                value={
                                    gatewayRoute.errorRate
                                }
                                icon={
                                    TriangleAlert
                                }
                                valueClassName={
                                    gatewayRoute.status ===
                                        "DEGRADED"
                                        ? "text-danger"
                                        : "text-success"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Response TB"
                                value={
                                    gatewayRoute.avgResponse
                                }
                                icon={
                                    Timer
                                }
                            />

                            <AdminGatewayMetricCard
                                title="p95"
                                value={
                                    gatewayRoute.p95
                                }
                                note={`p99 ${gatewayRoute.p99}`}
                                icon={
                                    Gauge
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* HTTP */}
                <AdminSection
                    title="HTTP response"
                    description="Phân bổ mã phản hồi của route"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <HttpRow
                            code="2xx"
                            value={
                                gatewayRoute.http2xx
                            }
                            valueClassName="text-success"
                        />

                        <HttpRow
                            code="4xx"
                            value={
                                gatewayRoute.http4xx
                            }
                            valueClassName="text-[#587C8D]"
                        />

                        <HttpRow
                            code="5xx"
                            value={
                                gatewayRoute.http5xx
                            }
                            valueClassName={
                                Number(
                                    gatewayRoute.http5xx.replace(
                                        "%",
                                        "",
                                    ),
                                ) >
                                    1
                                    ? "text-danger"
                                    : "text-text"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Policy */}
                <AdminSection
                    title="Gateway policy"
                    description="Timeout, retry và cơ chế bảo vệ"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <InfoRow
                            label="Timeout"
                            value={
                                gatewayRoute.timeout
                            }
                        />

                        <InfoRow
                            label="Retry"
                            value={
                                gatewayRoute.retryEnabled
                                    ? `${gatewayRoute.retryCount} lần`
                                    : "Tắt"
                            }
                        />

                        <InfoRow
                            label="Rate limit"
                            value={
                                gatewayRoute.rateLimit
                            }
                        />

                        <InfoRow
                            label="Circuit breaker"
                            value={
                                gatewayRoute.circuitBreaker
                            }
                            valueClassName={
                                gatewayRoute.circuitBreaker ===
                                    "CLOSED"
                                    ? "text-success"
                                    : gatewayRoute.circuitBreaker ===
                                        "OPEN"
                                        ? "text-danger"
                                        : "text-amber-700"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Recent Errors */}
                <AdminSection
                    title="Lỗi gần đây"
                    description={
                        gatewayRoute.recentErrors.length >
                            0
                            ? "Các lỗi gần nhất trên route"
                            : "Chưa có lỗi đáng chú ý"
                    }
                >
                    {gatewayRoute.recentErrors.length >
                        0 ? (
                        <View className="overflow-hidden rounded-xl border border-border bg-white">
                            {gatewayRoute.recentErrors.map(
                                (
                                    error,
                                    index,
                                ) => (
                                    <View
                                        key={
                                            error.id
                                        }
                                        className={`px-4 py-4 ${index !==
                                            gatewayRoute
                                                .recentErrors
                                                .length -
                                            1
                                            ? "border-b border-border"
                                            : ""
                                            }`}
                                    >
                                        <View className="flex-row items-start justify-between gap-3">
                                            <View className="flex-1">
                                                <Text className="text-xs font-semibold text-danger">
                                                    {
                                                        error.code
                                                    }
                                                </Text>

                                                <Text className="mt-2 text-xs leading-5 text-text">
                                                    {
                                                        error.message
                                                    }
                                                </Text>
                                            </View>

                                            <Text className="text-[10px] text-text-secondary">
                                                {
                                                    error.time
                                                }
                                            </Text>
                                        </View>
                                    </View>
                                ),
                            )}
                        </View>
                    ) : (
                        <View className="rounded-xl border border-border bg-white p-4">
                            <Text className="text-sm text-text">
                                Không có lỗi đáng
                                chú ý trong thời
                                gian gần nhất.
                            </Text>
                        </View>
                    )}
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function RouteStatusBadge({
    status,
}: {
    status:
    RouteStatus;
}) {
    const configs = {
        HEALTHY: {
            label:
                "HEALTHY",

            container:
                "bg-emerald-50",

            text:
                "text-success",
        },

        DEGRADED: {
            label:
                "DEGRADED",

            container:
                "bg-[#587C8D]/10",

            text:
                "text-[#587C8D]",
        },

        DOWN: {
            label:
                "DOWN",

            container:
                "bg-red-50",

            text:
                "text-danger",
        },
    } as const;

    const config =
        configs[status];

    return (
        <View
            className={`rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-bold ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

function InfoRow({
    label,
    value,
    valueClassName = "text-text",
    showDivider = true,
}: {
    label: string;
    value: string;
    valueClassName?: string;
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
                className={`max-w-[64%] text-right text-xs font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

function HttpRow({
    code,
    value,
    valueClassName,
    showDivider = true,
}: {
    code: string;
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
                {code}
            </Text>

            <Text
                className={`text-sm font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}
