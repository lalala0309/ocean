import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    Ban,
    CircleGauge,
    Clock3,
    Cpu,
    FileText,
    Gauge,
    HardDrive,
    MemoryStick,
    Network,
    Power,
    RefreshCw,
    RotateCw,
    Server,
    Settings2,
    ShieldAlert
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminServiceMetricCard from "../../../../components/admin/monitoring/microservices/AdminServiceMetricCard";

import AdminServiceDependencyItem from "../../../../components/admin/monitoring/microservices/AdminServiceDependencyItem";

import AdminServiceActionConfirmModal, {
    type ServiceActionType,
} from "../../../../components/admin/monitoring/microservices/AdminServiceActionConfirmModal";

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
        "AdminServiceHealth"
    >;

type ServiceStatus =
    | "UP"
    | "DOWN"
    | "DEGRADED"
    | "STARTING"
    | "UNKNOWN";

type ServiceDetail = {
    serviceName: string;

    displayName: string;

    status: ServiceStatus;

    instanceId: string;

    ip: string;

    port: number;

    version: string;

    startedAt: string;

    uptime: string;

    lastCheckedAt: string;

    restartCount: number;

    metrics: {
        responseAvg: string;

        p50: string;

        p95: string;

        p99: string;

        requestPerMinute: string;

        errorRate: string;

        threadCount: string;

        heapUsed: string;

        heapMax: string;

        cpu: string;

        ram: string;

        disk: string;

        networkIn: string;

        networkOut: string;
    };

    dependencies: {
        dependencyId: string;

        name: string;

        type: string;

        status:
        | "UP"
        | "DOWN"
        | "DEGRADED"
        | "UNKNOWN";

        responseTime?: string;

        serviceName?: string;
    }[];
};

/* =========================
   MOCK DATA
========================= */

const MOCK_SERVICES: Record<
    string,
    ServiceDetail
> = {
    "PAYMENT-SERVICE": {
        serviceName:
            "PAYMENT-SERVICE",

        displayName:
            "Payment Service",

        status:
            "DEGRADED",

        instanceId:
            "PAYMENT-SERVICE:8083",

        ip:
            "192.168.1.2",

        port:
            8083,

        version:
            "1.0.0",

        startedAt:
            "11/08/2026 · 19:42",

        uptime:
            "2 giờ 14 phút",

        lastCheckedAt:
            "8 giây trước",

        restartCount:
            1,

        metrics: {
            responseAvg:
                "168 ms",

            p50:
                "122 ms",

            p95:
                "420 ms",

            p99:
                "810 ms",

            requestPerMinute:
                "1.842",

            errorRate:
                "2,8%",

            threadCount:
                "47",

            heapUsed:
                "286 MB",

            heapMax:
                "512 MB",

            cpu:
                "46%",

            ram:
                "61%",

            disk:
                "38%",

            networkIn:
                "4,8 MB/s",

            networkOut:
                "2,1 MB/s",
        },
        dependencies: [
            {
                dependencyId:
                    "MYSQL",

                name:
                    "MySQL Payment DB",

                type:
                    "Database",

                status:
                    "UP",

                responseTime:
                    "18 ms",
            },

            {
                dependencyId:
                    "BOOKING-SERVICE",

                name:
                    "BOOKING-SERVICE",

                type:
                    "Feign Client",

                status:
                    "UP",

                responseTime:
                    "62 ms",

                serviceName:
                    "BOOKING-SERVICE",
            },

            {
                dependencyId:
                    "SEPAY",

                name:
                    "SePay Webhook",

                type:
                    "External",

                status:
                    "DEGRADED",

                responseTime:
                    "540 ms",
            },

            {
                dependencyId:
                    "EUREKA",

                name:
                    "Eureka",

                type:
                    "Service Registry",

                status:
                    "UP",

                responseTime:
                    "12 ms",
            },
        ],
    },

    "AUTH-SERVICE": {
        serviceName:
            "AUTH-SERVICE",

        displayName:
            "Auth Service",

        status:
            "UP",

        instanceId:
            "AUTH-SERVICE:8081",

        ip:
            "192.168.1.2",

        port:
            8081,

        version:
            "1.0.0",

        startedAt:
            "11/08/2026 · 18:10",

        uptime:
            "3 giờ 46 phút",

        lastCheckedAt:
            "6 giây trước",

        restartCount:
            0,

        metrics: {
            responseAvg:
                "82 ms",

            p50:
                "61 ms",

            p95:
                "178 ms",

            p99:
                "310 ms",

            requestPerMinute:
                "2.421",

            errorRate:
                "0,7%",

            threadCount:
                "38",

            heapUsed:
                "245 MB",

            heapMax:
                "512 MB",

            cpu:
                "31%",

            ram:
                "54%",

            disk:
                "32%",

            networkIn:
                "3,2 MB/s",

            networkOut:
                "1,6 MB/s",
        },

        dependencies: [
            {
                dependencyId:
                    "MYSQL",

                name:
                    "MySQL Auth DB",

                type:
                    "Database",

                status:
                    "UP",

                responseTime:
                    "13 ms",
            },

            {
                dependencyId:
                    "REDIS",

                name:
                    "Redis",

                type:
                    "Cache",

                status:
                    "UP",

                responseTime:
                    "4 ms",
            },

            {
                dependencyId:
                    "EUREKA",

                name:
                    "Eureka",

                type:
                    "Service Registry",

                status:
                    "UP",

                responseTime:
                    "11 ms",
            },
        ],
    },
};

const DEFAULT_SERVICE =
    MOCK_SERVICES[
    "PAYMENT-SERVICE"
    ];

/* =========================
   SCREEN
========================= */

export default function AdminServiceHealthScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const serviceName =
        route.params
            ?.serviceName ??
        "PAYMENT-SERVICE";

    const service =
        MOCK_SERVICES[
        serviceName
        ] ??
        DEFAULT_SERVICE;

    const [
        confirmAction,
        setConfirmAction,
    ] =
        useState<ServiceActionType | null>(
            null,
        );

    const confirmInfrastructureAction =
        () => {
            if (!confirmAction) {
                return;
            }

            console.log(
                "SERVICE ACTION:",
                {
                    service:
                        service.serviceName,

                    action:
                        confirmAction,
                },
            );

            setConfirmAction(
                null,
            );
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết service"
                subtitle={
                    service.serviceName
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Main status */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sky">
                            <Server
                                size={23}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            service.displayName
                                        }
                                    </Text>

                                    <Text className="mt-1 text-[11px] font-semibold text-text-secondary">
                                        {
                                            service.instanceId
                                        }
                                    </Text>
                                </View>

                                <ServiceStatusBadge
                                    status={
                                        service.status
                                    }
                                />
                            </View>

                            <View className="mt-4 flex-row items-center gap-2">
                                <Clock3
                                    size={14}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    Kiểm tra{" "}
                                    {
                                        service.lastCheckedAt
                                    }
                                </Text>
                            </View>
                        </View>
                    </View>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Manual health check:",
                                service.serviceName,
                            );
                        }}
                        className="mt-4 flex-row items-center justify-center gap-2 rounded-xl bg-[#587C8D] px-4 py-3.5 active:opacity-90"
                    >
                        <RefreshCw
                            size={17}
                            color="#FFFFFF"
                        />

                        <Text className="text-sm font-black text-white">
                            Kiểm tra health
                        </Text>
                    </Pressable>
                </View>

                {/* Instance */}
                <AdminSection
                    title="Thông tin instance"
                    description="Thông tin đăng ký Eureka và phiên bản đang chạy"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <InfoRow
                            label="Service ID"
                            value={
                                service.serviceName
                            }
                        />

                        <InfoRow
                            label="Instance ID"
                            value={
                                service.instanceId
                            }
                        />

                        <InfoRow
                            label="Địa chỉ"
                            value={`${service.ip}:${service.port}`}
                        />

                        <InfoRow
                            label="Version"
                            value={`v${service.version}`}
                        />

                        <InfoRow
                            label="Khởi động"
                            value={
                                service.startedAt
                            }
                        />

                        <InfoRow
                            label="Uptime"
                            value={
                                service.uptime
                            }
                        />

                        <InfoRow
                            label="Số lần restart"
                            value={String(
                                service.restartCount,
                            )}
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Response */}
                <AdminSection
                    title="Thời gian phản hồi"
                    description="Latency trung bình và percentile"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminServiceMetricCard
                                title="Trung bình"
                                value={
                                    service.metrics.responseAvg
                                }
                                icon={
                                    Activity
                                }
                            />

                            <AdminServiceMetricCard
                                title="p50"
                                value={
                                    service.metrics.p50
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminServiceMetricCard
                                title="p95"
                                value={
                                    service.metrics.p95
                                }
                                valueClassName="text-[#587C8D]"
                            />

                            <AdminServiceMetricCard
                                title="p99"
                                value={
                                    service.metrics.p99
                                }
                                valueClassName={
                                    service.status ===
                                        "DEGRADED"
                                        ? "text-danger"
                                        : "text-text"
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Traffic */}
                <AdminSection
                    title="Request & lỗi"
                    description="Lưu lượng service gần nhất"
                >
                    <View className="flex-row gap-1">
                        <AdminServiceMetricCard
                            title="Request/phút"
                            value={
                                service.metrics.requestPerMinute
                            }
                            icon={
                                Gauge
                            }
                        />

                        <AdminServiceMetricCard
                            title="Tỷ lệ lỗi"
                            value={
                                service.metrics.errorRate
                            }
                            icon={
                                ShieldAlert
                            }
                            valueClassName={
                                service.status ===
                                    "DEGRADED"
                                    ? "text-danger"
                                    : "text-success"
                            }
                        />
                    </View>
                </AdminSection>

                {/* Runtime */}
                <AdminSection
                    title="Runtime"
                    description="Thread và bộ nhớ JVM"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <InfoRow
                            label="Thread"
                            value={
                                service.metrics.threadCount
                            }
                        />

                        <InfoRow
                            label="Heap đang dùng"
                            value={
                                service.metrics.heapUsed
                            }
                        />

                        <InfoRow
                            label="Heap tối đa"
                            value={
                                service.metrics.heapMax
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Resources */}
                <AdminSection
                    title="Tài nguyên"
                    description="CPU, RAM, disk và network"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminServiceMetricCard
                                title="CPU"
                                value={
                                    service.metrics.cpu
                                }
                                icon={
                                    Cpu
                                }
                            />

                            <AdminServiceMetricCard
                                title="RAM"
                                value={
                                    service.metrics.ram
                                }
                                icon={
                                    MemoryStick
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminServiceMetricCard
                                title="Disk"
                                value={
                                    service.metrics.disk
                                }
                                icon={
                                    HardDrive
                                }
                            />

                            <AdminServiceMetricCard
                                title="Network"
                                value={`${service.metrics.networkIn} ↓`}
                                note={`${service.metrics.networkOut} ↑`}
                                icon={
                                    Network
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Dependency */}
                <AdminSection
                    title="Dependency health"
                    description="Trạng thái các thành phần service đang phụ thuộc"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {service.dependencies.map(
                            (
                                dependency,
                                index,
                            ) => (
                                <AdminServiceDependencyItem
                                    key={`${dependency.name}-${index}`}
                                    name={
                                        dependency.name
                                    }
                                    type={
                                        dependency.type
                                    }
                                    status={
                                        dependency.status
                                    }
                                    responseTime={
                                        dependency.responseTime
                                    }
                                    showDivider={
                                        index !==
                                        service.dependencies.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminServiceDependencyDetail",
                                            {
                                                serviceName:
                                                    service.serviceName,

                                                dependencyId:
                                                    dependency.dependencyId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Diagnostic */}
                <AdminSection
                    title="Chẩn đoán"
                    description="Thông tin phục vụ phân tích sự cố"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <ActionRow
                            icon={FileText}
                            title="Xem log"
                            description="Log runtime và lỗi gần nhất"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            service.serviceName,
                                    },
                                );
                            }}
                        />

                        <ActionRow
                            icon={Settings2}
                            title="Cấu hình đang chạy"
                            description="Profile và thuộc tính runtime"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceRuntimeConfig",
                                    {
                                        serviceName:
                                            service.serviceName,
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Control */}
                <AdminSection
                    title="Điều khiển service"
                    description="Chỉ sử dụng trong môi trường quản trị được kiểm soát"
                >
                    <View className="gap-3">
                        <ServiceActionButton
                            icon={
                                CircleGauge
                            }
                            title="Đưa vào maintenance"
                            description="Đánh dấu service đang bảo trì"
                            onPress={() => {
                                setConfirmAction(
                                    "MAINTENANCE",
                                );
                            }}
                        />

                        <ServiceActionButton
                            icon={
                                Ban
                            }
                            title="Loại khỏi nhận traffic"
                            description="Không nhận request mới nếu hạ tầng hỗ trợ"
                            onPress={() => {
                                setConfirmAction(
                                    "REMOVE_TRAFFIC",
                                );
                            }}
                        />

                        <ServiceActionButton
                            icon={
                                RotateCw
                            }
                            title="Restart service"
                            description="Khởi động lại instance"
                            danger
                            onPress={() => {
                                setConfirmAction(
                                    "RESTART",
                                );
                            }}
                        />

                        <ServiceActionButton
                            icon={
                                Power
                            }
                            title="Dừng service"
                            description="Ngừng instance đang chạy"
                            danger
                            onPress={() => {
                                setConfirmAction(
                                    "STOP",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Audit notice */}
                <View className="mb-6 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <ShieldAlert
                        size={19}
                        color="#D97706"
                    />

                    <Text className="flex-1 text-xs leading-5 text-amber-800">
                        Mọi thao tác điều
                        khiển hạ tầng phải
                        yêu cầu xác nhận mạnh
                        và được ghi lại trong
                        Audit Log.
                    </Text>
                </View>
            </AdminScreenContainer>

            <AdminServiceActionConfirmModal
                visible={
                    confirmAction !==
                    null
                }
                serviceName={
                    service.serviceName
                }
                action={
                    confirmAction
                }
                onClose={() => {
                    setConfirmAction(
                        null,
                    );
                }}
                onConfirm={
                    confirmInfrastructureAction
                }
            />
        </AdminLayout>
    );
}

/* =========================
   STATUS
========================= */

function ServiceStatusBadge({
    status,
}: {
    status: ServiceStatus;
}) {
    const config = {
        UP: {
            label: "UP",
            container:
                "bg-emerald-50",
            text:
                "text-success",
        },

        DOWN: {
            label: "DOWN",
            container:
                "bg-red-50",
            text:
                "text-danger",
        },

        DEGRADED: {
            label: "DEGRADED",
            container:
                "bg-[#587C8D]/10",
            text:
                "text-[#587C8D]",
        },

        STARTING: {
            label: "STARTING",
            container:
                "bg-amber-50",
            text:
                "text-amber-700",
        },

        UNKNOWN: {
            label: "UNKNOWN",
            container:
                "bg-slate-100",
            text:
                "text-slate-600",
        },
    }[status];

    return (
        <View
            className={`rounded-lg px-2.5 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-black ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

/* =========================
   INFO ROW
========================= */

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
            className={`flex-row items-start justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={2}
                className="max-w-[64%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

/* =========================
   ACTION ROW
========================= */

function ActionRow({
    icon: Icon,
    title,
    description,
    showDivider = true,
    onPress,
}: {
    icon: LucideIcon;

    title: string;

    description: string;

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
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-bold text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </Pressable>
    );
}

/* =========================
   SERVICE ACTION
========================= */

function ServiceActionButton({
    icon: Icon,
    title,
    description,
    danger = false,
    onPress,
}: {
    icon: LucideIcon;

    title: string;

    description: string;

    danger?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 rounded-2xl border p-4 active:opacity-80 ${danger
                ? "border-red-200 bg-red-50"
                : "border-border bg-white"
                }`}
        >
            <View
                className={`h-10 w-10 items-center justify-center rounded-xl ${danger
                    ? "bg-red-100"
                    : "bg-sky"
                    }`}
            >
                <Icon
                    size={18}
                    color={
                        danger
                            ? "#DC2626"
                            : "#2F416D"
                    }
                />
            </View>

            <View className="flex-1">
                <Text
                    className={`text-sm font-black ${danger
                        ? "text-danger"
                        : "text-text"
                        }`}
                >
                    {title}
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </Pressable>
    );
}
