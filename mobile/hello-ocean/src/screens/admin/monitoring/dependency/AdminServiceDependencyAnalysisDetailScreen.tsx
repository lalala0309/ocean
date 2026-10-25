import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    BellRing,
    FileText,
    GitBranch,
    Network,
    Radar,
    RotateCcw,
    Server,
    ShieldCheck,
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

import AdminDependencyMetricCard from "../../../../components/admin/monitoring/dependency/AdminDependencyMetricCard";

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
        "AdminServiceDependencyAnalysisDetail"
    >;

type DependencyStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

type DependencySource =
    | "DECLARED"
    | "TRACE";

type CircuitBreakerStatus =
    | "CLOSED"
    | "OPEN"
    | "HALF_OPEN"
    | "NONE";

type ImpactLevel =
    | "NONE"
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

type ImpactItem = {
    id: string;
    functionName: string;
    module: string;
    impact: ImpactLevel;
    description: string;
    available: boolean;
    maintenanceNotice: boolean;
};

type DependencyDetail = {
    id: string;

    ownerService: string;
    dependencyName: string;

    status: DependencyStatus;
    source: DependencySource;

    required: boolean;
    hasFallback: boolean;

    circuitBreaker:
    CircuitBreakerStatus;

    retryEnabled: boolean;
    retryCount: number;

    timeout: string;

    requestRate: string;
    errorRate: string;
    avgLatency: string;
    p95: string;

    topologyNodeId?: string;
    topologyConnectionId?: string;

    serviceName: string;

    impactPath: string[];

    impacts: ImpactItem[];

    recommendation: string;
};

const DEPENDENCY_DETAILS: Record<
    string,
    DependencyDetail
> = {
    "dep-payment-mysql": {
        id: "dep-payment-mysql",

        ownerService:
            "PAYMENT-SERVICE",

        dependencyName:
            "MySQL payment_db",

        status:
            "DEGRADED",

        source:
            "DECLARED",

        required:
            true,

        hasFallback:
            false,

        circuitBreaker:
            "NONE",

        retryEnabled:
            true,

        retryCount:
            2,

        timeout:
            "3 s",

        requestRate:
            "148 op/s",

        errorRate:
            "0,8%",

        avgLatency:
            "84 ms",

        p95:
            "210 ms",

        topologyNodeId:
            "payment-mysql",

        topologyConnectionId:
            "conn-payment-mysql",

        serviceName:
            "PAYMENT-SERVICE",

        impactPath: [
            "MySQL payment_db",
            "PAYMENT-SERVICE",
            "Xác nhận thanh toán",
            "Xác nhận Booking",
        ],

        impacts: [
            {
                id:
                    "impact-transfer",

                functionName:
                    "Thanh toán chuyển khoản",

                module:
                    "Payment",

                impact:
                    "CRITICAL",

                description:
                    "Không thể ghi nhận và xác nhận giao dịch mới nếu payment_db mất khả dụng.",

                available:
                    false,

                maintenanceNotice:
                    true,
            },

            {
                id:
                    "impact-booking",

                functionName:
                    "Xác nhận Booking",

                module:
                    "Booking",

                impact:
                    "HIGH",

                description:
                    "Booking có thể bị chậm xác nhận khi trạng thái thanh toán chưa được cập nhật.",

                available:
                    true,

                maintenanceNotice:
                    true,
            },

            {
                id:
                    "impact-chat",

                functionName:
                    "Chat",

                module:
                    "Chat",

                impact:
                    "NONE",

                description:
                    "Chat không phụ thuộc trực tiếp vào payment_db.",

                available:
                    true,

                maintenanceNotice:
                    false,
            },

            {
                id:
                    "impact-login",

                functionName:
                    "Đăng nhập",

                module:
                    "Authentication",

                impact:
                    "NONE",

                description:
                    "AUTH-SERVICE không phụ thuộc vào payment_db.",

                available:
                    true,

                maintenanceNotice:
                    false,
            },
        ],

        recommendation:
            "Theo dõi latency của payment_db. Nếu trạng thái DEGRADED kéo dài hoặc error rate vượt ngưỡng, nên thông báo bảo trì cho chức năng Thanh toán và cảnh báo khả năng xác nhận Booking bị chậm.",
    },

    "dep-payment-redis": {
        id: "dep-payment-redis",

        ownerService:
            "PAYMENT-SERVICE",

        dependencyName:
            "Redis",

        status:
            "UP",

        source:
            "TRACE",

        required:
            false,

        hasFallback:
            true,

        circuitBreaker:
            "CLOSED",

        retryEnabled:
            true,

        retryCount:
            1,

        timeout:
            "500 ms",

        requestRate:
            "486 op/s",

        errorRate:
            "0,1%",

        avgLatency:
            "8 ms",

        p95:
            "26 ms",

        topologyNodeId:
            "redis",

        topologyConnectionId:
            "conn-payment-redis",

        serviceName:
            "PAYMENT-SERVICE",

        impactPath: [
            "Redis",
            "PAYMENT-SERVICE",
            "Payment session cache",
        ],

        impacts: [
            {
                id:
                    "impact-payment-cache",

                functionName:
                    "Payment session cache",

                module:
                    "Payment",

                impact:
                    "MEDIUM",

                description:
                    "Khi Redis không khả dụng, hệ thống có thể chuyển sang xử lý trực tiếp từ database.",

                available:
                    true,

                maintenanceNotice:
                    false,
            },
        ],

        recommendation:
            "Redis hiện ổn định và có fallback. Chưa cần thông báo bảo trì; tiếp tục theo dõi cache hit, latency và retry.",
    },

    "dep-booking-payment": {
        id: "dep-booking-payment",

        ownerService:
            "BOOKING-SERVICE",

        dependencyName:
            "PAYMENT-SERVICE",

        status:
            "DEGRADED",

        source:
            "TRACE",

        required:
            true,

        hasFallback:
            true,

        circuitBreaker:
            "HALF_OPEN",

        retryEnabled:
            true,

        retryCount:
            2,

        timeout:
            "5 s",

        requestRate:
            "162 req/s",

        errorRate:
            "2,8%",

        avgLatency:
            "168 ms",

        p95:
            "420 ms",

        topologyNodeId:
            "payment-service",

        topologyConnectionId:
            "conn-booking-payment",

        serviceName:
            "BOOKING-SERVICE",

        impactPath: [
            "PAYMENT-SERVICE",
            "BOOKING-SERVICE",
            "Xác nhận thanh toán",
            "Hoàn tất Booking",
        ],

        impacts: [
            {
                id:
                    "impact-booking-payment",

                functionName:
                    "Xác nhận thanh toán Booking",

                module:
                    "Booking",

                impact:
                    "HIGH",

                description:
                    "Booking vẫn tồn tại nhưng việc cập nhật trạng thái thanh toán có thể bị trì hoãn.",

                available:
                    true,

                maintenanceNotice:
                    true,
            },

            {
                id:
                    "impact-chat-2",

                functionName:
                    "Chat",

                module:
                    "Chat",

                impact:
                    "NONE",

                description:
                    "Chat tiếp tục hoạt động độc lập với PAYMENT-SERVICE.",

                available:
                    true,

                maintenanceNotice:
                    false,
            },
        ],

        recommendation:
            "Circuit breaker đang HALF_OPEN. Nên tiếp tục giới hạn retry, theo dõi timeout và chuẩn bị thông báo về khả năng thanh toán hoặc xác nhận Booking bị chậm.",
    },

    "dep-payment-booking": {
        id: "dep-payment-booking",

        ownerService:
            "PAYMENT-SERVICE",

        dependencyName:
            "BOOKING-SERVICE",

        status:
            "UP",

        source:
            "TRACE",

        required:
            true,

        hasFallback:
            false,

        circuitBreaker:
            "NONE",

        retryEnabled:
            false,

        retryCount:
            0,

        timeout:
            "3 s",

        requestRate:
            "162 req/s",

        errorRate:
            "0,9%",

        avgLatency:
            "104 ms",

        p95:
            "214 ms",

        topologyNodeId:
            "booking-service",

        topologyConnectionId:
            "conn-booking-payment",

        serviceName:
            "PAYMENT-SERVICE",

        impactPath: [
            "BOOKING-SERVICE",
            "PAYMENT-SERVICE",
            "Đối chiếu Booking",
        ],

        impacts: [
            {
                id:
                    "impact-booking-reference",

                functionName:
                    "Đối chiếu Booking",

                module:
                    "Payment",

                impact:
                    "MEDIUM",

                description:
                    "Payment cần thông tin Booking để đối chiếu một số nghiệp vụ thanh toán.",

                available:
                    true,

                maintenanceNotice:
                    false,
            },
        ],

        recommendation:
            "Dependency hiện UP. Không cần hành động bảo trì; tiếp tục theo dõi latency và error rate.",
    },
};

export default function AdminServiceDependencyAnalysisDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        dependencyId,
    } = route.params;

    const dependency =
        DEPENDENCY_DETAILS[
        dependencyId
        ];

    if (!dependency) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết Dependency"
                    subtitle={
                        dependencyId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy dependency.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết Dependency"
                subtitle={
                    dependency.dependencyName
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <DependencySummary
                    dependency={
                        dependency
                    }
                />

                <AdminSection
                    title="Hiệu năng"
                    description="Chỉ số của dependency hiện tại"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDependencyMetricCard
                                title="Request rate"
                                value={
                                    dependency.requestRate
                                }
                                icon={
                                    Activity
                                }
                            />

                            <AdminDependencyMetricCard
                                title="Error rate"
                                value={
                                    dependency.errorRate
                                }
                                icon={
                                    AlertTriangle
                                }
                                valueClassName={
                                    dependency.status ===
                                        "DOWN"
                                        ? "text-danger"
                                        : dependency.status ===
                                            "DEGRADED"
                                            ? "text-amber-700"
                                            : "text-text"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDependencyMetricCard
                                title="Avg latency"
                                value={
                                    dependency.avgLatency
                                }
                                icon={
                                    Timer
                                }
                            />

                            <AdminDependencyMetricCard
                                title="p95"
                                value={
                                    dependency.p95
                                }
                                icon={
                                    GitBranch
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Cơ chế chịu lỗi"
                    description="Circuit breaker, retry, fallback và timeout"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ResilienceRow
                            icon={
                                ShieldCheck
                            }
                            label="Circuit breaker"
                            value={
                                dependency.circuitBreaker
                            }
                        />

                        <ResilienceRow
                            icon={
                                RotateCcw
                            }
                            label="Retry"
                            value={
                                dependency.retryEnabled
                                    ? `Bật · tối đa ${dependency.retryCount} lần`
                                    : "Tắt"
                            }
                        />

                        <ResilienceRow
                            icon={
                                ShieldCheck
                            }
                            label="Fallback"
                            value={
                                dependency.hasFallback
                                    ? "Có"
                                    : "Không"
                            }
                        />

                        <ResilienceRow
                            icon={
                                Timer
                            }
                            label="Timeout"
                            value={
                                dependency.timeout
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Đường ảnh hưởng"
                    description="Chuỗi nghiệp vụ có thể bị tác động nếu dependency lỗi"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        {dependency.impactPath.map(
                            (
                                value,
                                index,
                            ) => (
                                <View
                                    key={`${dependency.id}-${value}`}
                                    className="items-center"
                                >
                                    <View className="w-full rounded-md bg-background px-3 py-3">
                                        <Text className="text-center text-xs font-medium text-text">
                                            {value}
                                        </Text>
                                    </View>

                                    {index !==
                                        dependency
                                            .impactPath
                                            .length -
                                        1 && (
                                            <View className="items-center py-1">
                                                <View className="h-4 w-px bg-[#587C8D]" />

                                                <Text className="text-[10px] text-[#587C8D]">
                                                    ↓
                                                </Text>
                                            </View>
                                        )}
                                </View>
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Ảnh hưởng nghiệp vụ"
                    description="Phân tích chức năng bị tác động bởi dependency"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {dependency.impacts.map(
                            (
                                impact,
                                index,
                            ) => (
                                <ImpactRow
                                    key={
                                        impact.id
                                    }
                                    impact={
                                        impact
                                    }
                                    showDivider={
                                        index !==
                                        dependency
                                            .impacts
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Khuyến nghị"
                    description="Đề xuất dựa trên trạng thái dependency"
                >
                    <View
                        className={`rounded-lg border p-4 ${dependency.status ===
                            "UP"
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-amber-200 bg-amber-50"
                            }`}
                    >
                        <Text
                            className={`text-xs font-medium ${dependency.status ===
                                "UP"
                                ? "text-emerald-800"
                                : "text-amber-800"
                                }`}
                        >
                            {
                                dependency.recommendation
                            }
                        </Text>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Phân tích liên quan"
                    description="Mở các nguồn giám sát liên quan"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {dependency.topologyNodeId && (
                            <RelatedRow
                                icon={
                                    Network
                                }
                                title="Topology Node"
                                description={
                                    dependency.dependencyName
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTopologyNodeDetail",
                                        {
                                            nodeId:
                                                dependency.topologyNodeId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {dependency.topologyConnectionId && (
                            <RelatedRow
                                icon={
                                    GitBranch
                                }
                                title="Topology Connection"
                                description={`${dependency.ownerService} → ${dependency.dependencyName}`}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTopologyConnectionDetail",
                                        {
                                            connectionId:
                                                dependency.topologyConnectionId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <RelatedRow
                            icon={
                                Server
                            }
                            title="Service Health"
                            description={
                                dependency.serviceName
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            dependency.serviceName,
                                    },
                                );
                            }}
                        />

                        <RelatedRow
                            icon={
                                Radar
                            }
                            title="Distributed Tracing"
                            description="Tìm trace liên quan đến dependency"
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
                            description={`Log của ${dependency.serviceName}`}
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            dependency.serviceName,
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

function DependencySummary({
    dependency,
}: {
    dependency:
    DependencyDetail;
}) {
    const config =
        getStatusConfig(
            dependency.status,
        );

    return (
        <View className="mb-5 rounded-lg border border-border bg-white p-4">
            <View className="flex-row items-start gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                    <GitBranch
                        size={18}
                        color="#587C8D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-sm font-medium text-text">
                                {
                                    dependency.dependencyName
                                }
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {
                                    dependency.ownerService
                                }
                                {" · "}
                                {dependency.source ===
                                    "DECLARED"
                                    ? "Khai báo"
                                    : "Suy ra từ trace"}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {
                                    dependency.status
                                }
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-2">
                        <SmallBadge
                            label={
                                dependency.required
                                    ? "Dependency bắt buộc"
                                    : "Dependency tùy chọn"
                            }
                            tone={
                                dependency.required
                                    ? "WARNING"
                                    : "NORMAL"
                            }
                        />

                        <SmallBadge
                            label={
                                dependency.hasFallback
                                    ? "Có fallback"
                                    : "Không fallback"
                            }
                            tone={
                                dependency.hasFallback
                                    ? "SUCCESS"
                                    : "NORMAL"
                            }
                        />
                    </View>
                </View>
            </View>
        </View>
    );
}

function ResilienceRow({
    icon: Icon,
    label,
    value,
    showDivider = true,
}: {
    icon: LucideIcon;
    label: string;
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
            <View className="h-8 w-8 items-center justify-center rounded-md bg-sky">
                <Icon
                    size={14}
                    color="#587C8D"
                />
            </View>

            <Text className="flex-1 text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="max-w-[48%] text-right text-xs font-medium text-text">
                {value}
            </Text>
        </View>
    );
}

function ImpactRow({
    impact,
    showDivider,
}: {
    impact:
    ImpactItem;

    showDivider: boolean;
}) {
    const config =
        getImpactConfig(
            impact.impact,
        );

    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {
                                    impact.functionName
                                }
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    impact.module
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {
                                    impact.impact
                                }
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                        {
                            impact.description
                        }
                    </Text>

                    <View className="mt-3 flex-row flex-wrap items-center gap-3">
                        <Text
                            className={`text-[9px] font-medium ${impact.available
                                ? "text-success"
                                : "text-danger"
                                }`}
                        >
                            {impact.available
                                ? "Vẫn hoạt động"
                                : "Bị gián đoạn"}
                        </Text>

                        {impact.maintenanceNotice && (
                            <View className="flex-row items-center gap-1">
                                <BellRing
                                    size={10}
                                    color="#D97706"
                                />

                                <Text className="text-[9px] text-amber-700">
                                    Nên thông báo bảo trì
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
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
                <Text className="text-sm font-medium text-text">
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

function SmallBadge({
    label,
    tone,
}: {
    label: string;

    tone:
    | "NORMAL"
    | "SUCCESS"
    | "WARNING";
}) {
    const config =
        tone ===
            "SUCCESS"
            ? {
                background:
                    "bg-emerald-50",
                text:
                    "text-success",
            }
            : tone ===
                "WARNING"
                ? {
                    background:
                        "bg-amber-50",
                    text:
                        "text-amber-700",
                }
                : {
                    background:
                        "bg-background",
                    text:
                        "text-text-secondary",
                };

    return (
        <View
            className={`rounded px-2 py-1 ${config.background}`}
        >
            <Text
                className={`text-[8px] font-medium ${config.text}`}
            >
                {label}
            </Text>
        </View>
    );
}

function getStatusConfig(
    status:
        DependencyStatus,
) {
    if (
        status ===
        "UP"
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
        "DEGRADED"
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

function getImpactConfig(
    impact:
        ImpactLevel,
) {
    switch (impact) {
        case "CRITICAL":
            return {
                container:
                    "bg-red-50",
                text:
                    "text-danger",
            };

        case "HIGH":
            return {
                container:
                    "bg-orange-50",
                text:
                    "text-orange-700",
            };

        case "MEDIUM":
            return {
                container:
                    "bg-amber-50",
                text:
                    "text-amber-700",
            };

        case "LOW":
            return {
                container:
                    "bg-sky",
                text:
                    "text-[#587C8D]",
            };

        default:
            return {
                container:
                    "bg-slate-100",
                text:
                    "text-slate-600",
            };
    }
}
