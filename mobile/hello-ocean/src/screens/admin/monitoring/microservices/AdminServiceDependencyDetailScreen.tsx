import {
    AlertTriangle,
    CheckCircle2,
    Clock3,
    Database,
    GitBranch,
    RefreshCw,
    Server,
    ShieldAlert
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

import type {
    NativeStackNavigationProp,
    RouteProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminDependencyMetricRow from "../../../../components/admin/monitoring/microservices/dependencies/AdminDependencyMetricRow";

import AdminDependencyStatusBadge, {
    type DependencyStatus,
} from "../../../../components/admin/monitoring/microservices/dependencies/AdminDependencyStatusBadge";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DependencyRoute =
    RouteProp<
        AdminStackParamList,
        "AdminServiceDependencyDetail"
    >;

type DependencyType =
    | "MICROSERVICE"
    | "DATABASE"
    | "CACHE"
    | "SERVICE_REGISTRY"
    | "EXTERNAL";

type HealthCheckItem = {
    name: string;

    status:
    DependencyStatus;

    value: string;
};

type ErrorItem = {
    id: string;

    time: string;

    message: string;

    code?: string;
};

type DependencyDetail = {
    parentServiceName: string;

    dependencyId: string;

    name: string;

    type: DependencyType;

    typeLabel: string;

    status:
    DependencyStatus;

    host: string;

    port?: number;

    endpoint?: string;

    targetServiceName?: string;

    lastCheckedAt: string;

    latencyAvg: string;

    p95: string;

    p99: string;

    errorRate: string;

    requestPerMinute?: string;

    timeout: string;

    retryEnabled: boolean;

    retryCount?: number;

    circuitBreaker?: string;

    healthChecks:
    HealthCheckItem[];

    recentErrors:
    ErrorItem[];
};

/* =========================
   MOCK DATA
========================= */

const MOCK_DEPENDENCIES: Record<
    string,
    DependencyDetail
> = {
    "PAYMENT-SERVICE:BOOKING-SERVICE": {
        parentServiceName:
            "PAYMENT-SERVICE",

        dependencyId:
            "BOOKING-SERVICE",

        name:
            "Booking Service",

        type:
            "MICROSERVICE",

        typeLabel:
            "Feign Client",

        status:
            "UP",

        host:
            "BOOKING-SERVICE",

        port:
            8082,

        endpoint:
            "/api/bookings/internal/**",

        targetServiceName:
            "BOOKING-SERVICE",

        lastCheckedAt:
            "8 giây trước",

        latencyAvg:
            "62 ms",

        p95:
            "184 ms",

        p99:
            "310 ms",

        errorRate:
            "0,8%",

        requestPerMinute:
            "842",

        timeout:
            "5000 ms",

        retryEnabled:
            false,

        circuitBreaker:
            "CLOSED",

        healthChecks: [
            {
                name:
                    "Service discovery",

                status:
                    "UP",

                value:
                    "Đã đăng ký Eureka",
            },

            {
                name:
                    "HTTP connectivity",

                status:
                    "UP",

                value:
                    "200 OK",
            },

            {
                name:
                    "Latency",

                status:
                    "UP",

                value:
                    "62 ms",
            },
        ],

        recentErrors: [
            {
                id:
                    "ERR-001",

                time:
                    "21:18",

                code:
                    "503",

                message:
                    "Booking Service tạm thời không phản hồi trong một request.",
            },
        ],
    },

    "PAYMENT-SERVICE:MYSQL": {
        parentServiceName:
            "PAYMENT-SERVICE",

        dependencyId:
            "MYSQL",

        name:
            "MySQL Payment DB",

        type:
            "DATABASE",

        typeLabel:
            "Database",

        status:
            "UP",

        host:
            "mysql",

        port:
            3306,

        endpoint:
            "payment_db",

        lastCheckedAt:
            "6 giây trước",

        latencyAvg:
            "18 ms",

        p95:
            "34 ms",

        p99:
            "51 ms",

        errorRate:
            "0,1%",

        timeout:
            "30000 ms",

        retryEnabled:
            true,

        retryCount:
            2,

        healthChecks: [
            {
                name:
                    "Connection",

                status:
                    "UP",

                value:
                    "Kết nối thành công",
            },

            {
                name:
                    "Pool",

                status:
                    "UP",

                value:
                    "8 / 20 connection",
            },

            {
                name:
                    "Query latency",

                status:
                    "UP",

                value:
                    "18 ms",
            },
        ],

        recentErrors: [],
    },

    "PAYMENT-SERVICE:SEPAY": {
        parentServiceName:
            "PAYMENT-SERVICE",

        dependencyId:
            "SEPAY",

        name:
            "SePay Webhook",

        type:
            "EXTERNAL",

        typeLabel:
            "External Service",

        status:
            "DEGRADED",

        host:
            "SePay",

        endpoint:
            "/webhook/payment",

        lastCheckedAt:
            "11 giây trước",

        latencyAvg:
            "540 ms",

        p95:
            "940 ms",

        p99:
            "1.4 s",

        errorRate:
            "3,2%",

        requestPerMinute:
            "126",

        timeout:
            "5000 ms",

        retryEnabled:
            true,

        retryCount:
            3,

        circuitBreaker:
            "HALF_OPEN",

        healthChecks: [
            {
                name:
                    "Connectivity",

                status:
                    "UP",

                value:
                    "Kết nối được",
            },

            {
                name:
                    "Latency",

                status:
                    "DEGRADED",

                value:
                    "540 ms",
            },

            {
                name:
                    "Error rate",

                status:
                    "DEGRADED",

                value:
                    "3,2%",
            },
        ],

        recentErrors: [
            {
                id:
                    "ERR-004",

                time:
                    "22:03",

                code:
                    "TIMEOUT",

                message:
                    "Webhook response vượt quá ngưỡng latency cảnh báo.",
            },

            {
                id:
                    "ERR-003",

                time:
                    "21:46",

                code:
                    "502",

                message:
                    "External endpoint trả về Bad Gateway.",
            },
        ],
    },
    "AUTH-SERVICE:REDIS": {
        parentServiceName:
            "AUTH-SERVICE",

        dependencyId:
            "REDIS",

        name:
            "Redis",

        type:
            "CACHE",

        typeLabel:
            "Cache / Session Store",

        status:
            "UP",

        host:
            "redis",

        port:
            6379,

        endpoint:
            "Redis TCP",

        lastCheckedAt:
            "5 giây trước",

        latencyAvg:
            "4 ms",

        p95:
            "8 ms",

        p99:
            "14 ms",

        errorRate:
            "0,1%",

        requestPerMinute:
            "1.286",

        timeout:
            "2000 ms",

        retryEnabled:
            true,

        retryCount:
            2,

        healthChecks: [
            {
                name:
                    "TCP connection",

                status:
                    "UP",

                value:
                    "Kết nối thành công",
            },

            {
                name:
                    "PING",

                status:
                    "UP",

                value:
                    "PONG · 4 ms",
            },

            {
                name:
                    "Read / Write",

                status:
                    "UP",

                value:
                    "Hoạt động bình thường",
            },

            {
                name:
                    "Memory",

                status:
                    "UP",

                value:
                    "126 MB đang sử dụng",
            },
        ],

        recentErrors: [],
    },
    "AUTH-SERVICE:MYSQL": {
        parentServiceName:
            "AUTH-SERVICE",

        dependencyId:
            "MYSQL",

        name:
            "MySQL Auth DB",

        type:
            "DATABASE",

        typeLabel:
            "MySQL Database",

        status:
            "UP",

        host:
            "mysql",

        port:
            3306,

        endpoint:
            "auth_db",

        lastCheckedAt:
            "6 giây trước",

        latencyAvg:
            "13 ms",

        p95:
            "28 ms",

        p99:
            "46 ms",

        errorRate:
            "0,1%",

        requestPerMinute:
            "1.964",

        timeout:
            "30000 ms",

        retryEnabled:
            true,

        retryCount:
            2,

        healthChecks: [
            {
                name:
                    "Connection",

                status:
                    "UP",

                value:
                    "Kết nối thành công",
            },

            {
                name:
                    "Connection pool",

                status:
                    "UP",

                value:
                    "6 / 20 connection",
            },

            {
                name:
                    "Query latency",

                status:
                    "UP",

                value:
                    "13 ms",
            },

            {
                name:
                    "Database",

                status:
                    "UP",

                value:
                    "auth_db",
            },
        ],

        recentErrors: [],
    },
    "AUTH-SERVICE:MYSQL": {
        parentServiceName:
            "AUTH-SERVICE",

        dependencyId:
            "MYSQL",

        name:
            "MySQL Auth DB",

        type:
            "DATABASE",

        typeLabel:
            "MySQL Database",

        status:
            "UP",

        host:
            "mysql",

        port:
            3306,

        endpoint:
            "auth_db",

        lastCheckedAt:
            "6 giây trước",

        latencyAvg:
            "13 ms",

        p95:
            "28 ms",

        p99:
            "46 ms",

        errorRate:
            "0,1%",

        requestPerMinute:
            "1.964",

        timeout:
            "30000 ms",

        retryEnabled:
            true,

        retryCount:
            2,

        healthChecks: [
            {
                name:
                    "Connection",

                status:
                    "UP",

                value:
                    "Kết nối thành công",
            },

            {
                name:
                    "Connection pool",

                status:
                    "UP",

                value:
                    "6 / 20 connection",
            },

            {
                name:
                    "Query latency",

                status:
                    "UP",

                value:
                    "13 ms",
            },

            {
                name:
                    "Database",

                status:
                    "UP",

                value:
                    "auth_db",
            },
        ],

        recentErrors: [],
    },
    "PAYMENT-SERVICE:EUREKA": {
        parentServiceName:
            "PAYMENT-SERVICE",

        dependencyId:
            "EUREKA",

        name:
            "Eureka Discovery Server",

        type:
            "SERVICE_REGISTRY",

        typeLabel:
            "Service Registry",

        status:
            "UP",

        host:
            "DISCOVERY-SERVER",

        port:
            8761,

        endpoint:
            "/eureka/",

        lastCheckedAt:
            "6 giây trước",

        latencyAvg:
            "12 ms",

        p95:
            "24 ms",

        p99:
            "39 ms",

        errorRate:
            "0%",

        timeout:
            "3000 ms",

        retryEnabled:
            true,

        retryCount:
            3,

        healthChecks: [
            {
                name:
                    "Registry connection",

                status:
                    "UP",

                value:
                    "Kết nối thành công",
            },

            {
                name:
                    "Registration",

                status:
                    "UP",

                value:
                    "PAYMENT-SERVICE đã đăng ký",
            },

            {
                name:
                    "Heartbeat",

                status:
                    "UP",

                value:
                    "Heartbeat bình thường",
            },
        ],

        recentErrors: [],
    },
};

const DEFAULT_DEPENDENCY =
    MOCK_DEPENDENCIES[
    "PAYMENT-SERVICE:BOOKING-SERVICE"
    ];

/* =========================
   SCREEN
========================= */

export default function AdminServiceDependencyDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<DependencyRoute>();

    const {
        serviceName,
        dependencyId,
    } = route.params;

    const key =
        `${serviceName}:${dependencyId}`;

    const dependency =
        MOCK_DEPENDENCIES[
        key
        ] ??
        DEFAULT_DEPENDENCY;

    const hasErrors =
        dependency.recentErrors.length >
        0;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết dependency"
                subtitle={
                    dependency.parentServiceName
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
                            {dependency.type ===
                                "DATABASE" ? (
                                <Database
                                    size={19}
                                    color="#2F416D"
                                />
                            ) : (
                                <GitBranch
                                    size={19}
                                    color="#2F416D"
                                />
                            )}
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-base font-bold text-text">
                                        {
                                            dependency.name
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs text-text-secondary">
                                        {
                                            dependency.typeLabel
                                        }
                                    </Text>
                                </View>

                                <AdminDependencyStatusBadge
                                    status={
                                        dependency.status
                                    }
                                />
                            </View>

                            <View className="mt-3 flex-row items-center gap-2">
                                <Clock3
                                    size={13}
                                    color="#64748B"
                                />

                                <Text className="text-[11px] text-text-secondary">
                                    Kiểm tra{" "}
                                    {
                                        dependency.lastCheckedAt
                                    }
                                </Text>
                            </View>
                        </View>
                    </View>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Manual dependency health check:",
                                dependency.dependencyId,
                            );
                        }}
                        className="mt-4 flex-row items-center justify-center gap-2 rounded-lg border border-[#587C8D] bg-white px-4 py-3 active:bg-cream"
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

                {/* Connection */}
                <AdminSection
                    title="Kết nối"
                    description="Thông tin endpoint đang được service sử dụng"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminDependencyMetricRow
                            label="Loại"
                            value={
                                dependency.typeLabel
                            }
                        />

                        <AdminDependencyMetricRow
                            label="Host"
                            value={
                                dependency.host
                            }
                        />

                        {dependency.port && (
                            <AdminDependencyMetricRow
                                label="Port"
                                value={String(
                                    dependency.port,
                                )}
                            />
                        )}

                        {dependency.endpoint && (
                            <AdminDependencyMetricRow
                                label="Endpoint"
                                value={
                                    dependency.endpoint
                                }
                            />
                        )}

                        <AdminDependencyMetricRow
                            label="Timeout"
                            value={
                                dependency.timeout
                            }
                        />

                        <AdminDependencyMetricRow
                            label="Retry"
                            value={
                                dependency.retryEnabled
                                    ? dependency.retryCount
                                        ? `Có · ${dependency.retryCount} lần`
                                        : "Có"
                                    : "Không"
                            }
                            showDivider={
                                !dependency.circuitBreaker
                            }
                        />

                        {dependency.circuitBreaker && (
                            <AdminDependencyMetricRow
                                label="Circuit breaker"
                                value={
                                    dependency.circuitBreaker
                                }
                                valueClassName={
                                    dependency.circuitBreaker ===
                                        "CLOSED"
                                        ? "text-success"
                                        : "text-[#587C8D]"
                                }
                                showDivider={
                                    false
                                }
                            />
                        )}
                    </View>
                </AdminSection>

                {/* Performance */}
                <AdminSection
                    title="Hiệu năng"
                    description="Latency và lỗi gần nhất"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminDependencyMetricRow
                            label="Latency trung bình"
                            value={
                                dependency.latencyAvg
                            }
                        />

                        <AdminDependencyMetricRow
                            label="p95"
                            value={
                                dependency.p95
                            }
                        />

                        <AdminDependencyMetricRow
                            label="p99"
                            value={
                                dependency.p99
                            }
                            valueClassName={
                                dependency.status ===
                                    "DEGRADED"
                                    ? "text-danger"
                                    : "text-text"
                            }
                        />

                        {dependency.requestPerMinute && (
                            <AdminDependencyMetricRow
                                label="Request/phút"
                                value={
                                    dependency.requestPerMinute
                                }
                            />
                        )}

                        <AdminDependencyMetricRow
                            label="Tỷ lệ lỗi"
                            value={
                                dependency.errorRate
                            }
                            valueClassName={
                                dependency.status ===
                                    "DEGRADED" ||
                                    dependency.status ===
                                    "DOWN"
                                    ? "text-danger"
                                    : "text-success"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Health checks */}
                <AdminSection
                    title="Health checks"
                    description="Kết quả kiểm tra từng thành phần"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {dependency.healthChecks.map(
                            (
                                item,
                                index,
                            ) => (
                                <HealthCheckRow
                                    key={
                                        item.name
                                    }
                                    name={
                                        item.name
                                    }
                                    status={
                                        item.status
                                    }
                                    value={
                                        item.value
                                    }
                                    showDivider={
                                        index !==
                                        dependency.healthChecks.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Related microservice */}
                {dependency.targetServiceName && (
                    <AdminSection
                        title="Service liên quan"
                        description="Dependency này là một microservice trong Ocean"
                    >
                        <Pressable
                            onPress={() => {
                                navigation.push(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            dependency.targetServiceName!,
                                    },
                                );
                            }}
                            className="flex-row items-center gap-3 rounded-xl border border-border bg-white p-4 active:bg-cream"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                                <Server
                                    size={18}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-sm font-semibold text-text">
                                    {
                                        dependency.targetServiceName
                                    }
                                </Text>

                                <Text className="mt-1 text-[11px] text-text-secondary">
                                    Mở chi tiết health
                                    của service
                                </Text>
                            </View>
                        </Pressable>
                    </AdminSection>
                )}

                {/* Recent errors */}
                <AdminSection
                    title="Lỗi gần đây"
                    description={
                        hasErrors
                            ? "Các lỗi liên quan đến dependency"
                            : "Chưa ghi nhận lỗi gần đây"
                    }
                >
                    {hasErrors ? (
                        <View className="overflow-hidden rounded-xl border border-border bg-white">
                            {dependency.recentErrors.map(
                                (
                                    error,
                                    index,
                                ) => (
                                    <View
                                        key={
                                            error.id
                                        }
                                        className={`px-4 py-3.5 ${index !==
                                            dependency.recentErrors.length -
                                            1
                                            ? "border-b border-border"
                                            : ""
                                            }`}
                                    >
                                        <View className="flex-row items-start gap-3">
                                            <AlertTriangle
                                                size={16}
                                                color="#DC2626"
                                            />

                                            <View className="flex-1">
                                                <View className="flex-row items-center justify-between gap-3">
                                                    <Text className="text-xs font-semibold text-danger">
                                                        {error.code ??
                                                            "ERROR"}
                                                    </Text>

                                                    <Text className="text-[10px] text-text-secondary">
                                                        {
                                                            error.time
                                                        }
                                                    </Text>
                                                </View>

                                                <Text className="mt-2 text-xs leading-5 text-text">
                                                    {
                                                        error.message
                                                    }
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                ),
                            )}
                        </View>
                    ) : (
                        <View className="flex-row items-center gap-3 rounded-xl border border-border bg-white p-4">
                            <CheckCircle2
                                size={18}
                                color="#059669"
                            />

                            <Text className="flex-1 text-sm text-text">
                                Không có lỗi đáng
                                chú ý trong khoảng
                                thời gian gần nhất.
                            </Text>
                        </View>
                    )}
                </AdminSection>

                {/* Notice */}
                <View className="mb-6 flex-row items-start gap-3 rounded-xl border border-sky bg-sky/30 p-4">
                    <ShieldAlert
                        size={18}
                        color="#2F416D"
                    />

                    <Text className="flex-1 text-xs leading-5 text-text-secondary">
                        Thông tin kết nối chỉ
                        hiển thị dữ liệu cần
                        thiết cho giám sát.
                        Credential, password,
                        token và secret không
                        được hiển thị.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   HEALTH ROW
========================= */

function HealthCheckRow({
    name,
    status,
    value,
    showDivider = true,
}: {
    name: string;

    status:
    DependencyStatus;

    value: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {name}
                </Text>

                <Text className="mt-1 text-[11px] text-text-secondary">
                    {value}
                </Text>
            </View>

            <AdminDependencyStatusBadge
                status={
                    status
                }
            />
        </View>
    );
}
