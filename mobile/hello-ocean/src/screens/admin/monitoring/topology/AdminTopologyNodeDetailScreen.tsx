import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    ArrowUpRight,
    Boxes,
    Database,
    FileText,
    Gauge,
    GitBranch,
    Network,
    Radar,
    Server,
    Timer,
    Zap,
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
        "AdminTopologyNodeDetail"
    >;

type NodeStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN"
    | "UNKNOWN";

type NodeType =
    | "GATEWAY"
    | "SERVICE"
    | "DATABASE"
    | "CACHE"
    | "WEBSOCKET"
    | "EXTERNAL"
    | "CLIENT";

type RelatedNode = {
    id: string;

    name: string;

    type:
    NodeType;

    status:
    NodeStatus;

    connectionType: string;

    requestRate?: string;

    latency?: string;
};

type TopologyNodeDetail = {
    id: string;

    name: string;

    type:
    NodeType;

    status:
    NodeStatus;

    environment: string;

    description: string;

    requestRate: string;

    errorRate: string;

    avgLatency: string;

    p95: string;

    uptime?: string;

    routeId?: string;

    serviceName?: string;

    apiId?: string;

    dependencyId?: string;

    upstream:
    RelatedNode[];

    downstream:
    RelatedNode[];
};

const NODE_DETAILS: Record<
    string,
    TopologyNodeDetail
> = {
    "api-gateway": {
        id:
            "api-gateway",

        name:
            "API-GATEWAY",

        type:
            "GATEWAY",

        status:
            "UP",

        environment:
            "PROD",

        description:
            "Điểm vào trung tâm của API Ocean, định tuyến request đến các microservice phía sau.",

        requestRate:
            "892 req/s",

        errorRate:
            "1,4%",

        avgLatency:
            "126 ms",

        p95:
            "318 ms",

        uptime:
            "99,98%",

        routeId:
            "payment-service",

        upstream: [
            {
                id:
                    "ocean-mobile",

                name:
                    "Ocean Mobile",

                type:
                    "CLIENT",

                status:
                    "UP",

                connectionType:
                    "HTTPS",

                requestRate:
                    "520 req/s",
            },
            {
                id:
                    "ocean-web",

                name:
                    "Ocean Web",

                type:
                    "CLIENT",

                status:
                    "UP",

                connectionType:
                    "HTTPS",

                requestRate:
                    "372 req/s",
            },
        ],

        downstream: [
            {
                id:
                    "auth-service",

                name:
                    "AUTH-SERVICE",

                type:
                    "SERVICE",

                status:
                    "UP",

                connectionType:
                    "HTTP",

                requestRate:
                    "284 req/s",

                latency:
                    "178 ms",
            },

            {
                id:
                    "booking-service",

                name:
                    "BOOKING-SERVICE",

                type:
                    "SERVICE",

                status:
                    "UP",

                connectionType:
                    "HTTP",

                requestRate:
                    "216 req/s",

                latency:
                    "214 ms",
            },

            {
                id:
                    "payment-service",

                name:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "DEGRADED",

                connectionType:
                    "HTTP",

                requestRate:
                    "168 req/s",

                latency:
                    "420 ms",
            },
        ],
    },

    "auth-service": {
        id:
            "auth-service",

        name:
            "AUTH-SERVICE",

        type:
            "SERVICE",

        status:
            "UP",

        environment:
            "PROD",

        description:
            "Xử lý đăng nhập, xác thực, JWT và thông tin tài khoản người dùng.",

        requestRate:
            "284 req/s",

        errorRate:
            "1,2%",

        avgLatency:
            "82 ms",

        p95:
            "178 ms",

        uptime:
            "99,99%",

        serviceName:
            "AUTH-SERVICE",

        apiId:
            "api-01",

        upstream: [
            {
                id:
                    "api-gateway",

                name:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "UP",

                connectionType:
                    "HTTP",

                requestRate:
                    "284 req/s",

                latency:
                    "178 ms",
            },
        ],

        downstream: [
            {
                id:
                    "auth-mysql",

                name:
                    "MySQL auth_db",

                type:
                    "DATABASE",

                status:
                    "UP",

                connectionType:
                    "DATABASE",

                requestRate:
                    "198 op/s",

                latency:
                    "34 ms",
            },
        ],
    },

    "booking-service": {
        id:
            "booking-service",

        name:
            "BOOKING-SERVICE",

        type:
            "SERVICE",

        status:
            "UP",

        environment:
            "PROD",

        description:
            "Quản lý vòng đời booking, trạng thái đơn và điều phối nghiệp vụ liên quan.",

        requestRate:
            "216 req/s",

        errorRate:
            "0,9%",

        avgLatency:
            "104 ms",

        p95:
            "214 ms",

        uptime:
            "99,97%",

        serviceName:
            "BOOKING-SERVICE",

        apiId:
            "api-02",

        upstream: [
            {
                id:
                    "api-gateway",

                name:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "UP",

                connectionType:
                    "HTTP",

                requestRate:
                    "216 req/s",

                latency:
                    "214 ms",
            },
        ],

        downstream: [
            {
                id:
                    "payment-service",

                name:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "DEGRADED",

                connectionType:
                    "HTTP",

                requestRate:
                    "162 req/s",

                latency:
                    "420 ms",
            },

            {
                id:
                    "call-service",

                name:
                    "CALL-SERVICE",

                type:
                    "SERVICE",

                status:
                    "UP",

                connectionType:
                    "HTTP / WebSocket",

                requestRate:
                    "64 req/s",

                latency:
                    "118 ms",
            },

            {
                id:
                    "booking-mysql",

                name:
                    "MySQL booking_db",

                type:
                    "DATABASE",

                status:
                    "UP",

                connectionType:
                    "DATABASE",

                requestRate:
                    "174 op/s",

                latency:
                    "28 ms",
            },
        ],
    },

    "payment-service": {
        id:
            "payment-service",

        name:
            "PAYMENT-SERVICE",

        type:
            "SERVICE",

        status:
            "DEGRADED",

        environment:
            "PROD",

        description:
            "Xử lý thanh toán, webhook, hoàn tiền và cập nhật trạng thái thanh toán của booking.",

        requestRate:
            "168 req/s",

        errorRate:
            "2,8%",

        avgLatency:
            "168 ms",

        p95:
            "420 ms",

        uptime:
            "99,62%",

        serviceName:
            "PAYMENT-SERVICE",

        apiId:
            "api-03",

        upstream: [
            {
                id:
                    "api-gateway",

                name:
                    "API-GATEWAY",

                type:
                    "GATEWAY",

                status:
                    "UP",

                connectionType:
                    "HTTP",

                requestRate:
                    "168 req/s",

                latency:
                    "420 ms",
            },

            {
                id:
                    "booking-service",

                name:
                    "BOOKING-SERVICE",

                type:
                    "SERVICE",

                status:
                    "UP",

                connectionType:
                    "HTTP",

                requestRate:
                    "162 req/s",

                latency:
                    "420 ms",
            },
        ],

        downstream: [
            {
                id:
                    "payment-mysql",

                name:
                    "MySQL payment_db",

                type:
                    "DATABASE",

                status:
                    "DEGRADED",

                connectionType:
                    "DATABASE",

                requestRate:
                    "148 op/s",

                latency:
                    "210 ms",
            },

            {
                id:
                    "redis",

                name:
                    "Redis",

                type:
                    "CACHE",

                status:
                    "UP",

                connectionType:
                    "REDIS",

                requestRate:
                    "486 op/s",

                latency:
                    "26 ms",
            },

            {
                id:
                    "external-payment",

                name:
                    "External Payment",

                type:
                    "EXTERNAL",

                status:
                    "UP",

                connectionType:
                    "HTTPS",

                requestRate:
                    "38 req/s",

                latency:
                    "480 ms",
            },
        ],
    },

    "payment-mysql": {
        id:
            "payment-mysql",

        name:
            "MySQL payment_db",

        type:
            "DATABASE",

        status:
            "DEGRADED",

        environment:
            "PROD",

        description:
            "Database lưu dữ liệu thanh toán, webhook, refund và reconciliation.",

        requestRate:
            "148 op/s",

        errorRate:
            "0,8%",

        avgLatency:
            "84 ms",

        p95:
            "210 ms",

        dependencyId:
            "mysql-payment-db",

        serviceName:
            "PAYMENT-SERVICE",

        upstream: [
            {
                id:
                    "payment-service",

                name:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "DEGRADED",

                connectionType:
                    "DATABASE",

                requestRate:
                    "148 op/s",

                latency:
                    "210 ms",
            },
        ],

        downstream:
            [],
    },

    redis: {
        id:
            "redis",

        name:
            "Redis",

        type:
            "CACHE",

        status:
            "UP",

        environment:
            "PROD",

        description:
            "Cache và lưu dữ liệu runtime dùng chung cho một số chức năng của Ocean.",

        requestRate:
            "486 op/s",

        errorRate:
            "0,1%",

        avgLatency:
            "8 ms",

        p95:
            "26 ms",

        dependencyId:
            "redis",

        serviceName:
            "PAYMENT-SERVICE",

        upstream: [
            {
                id:
                    "payment-service",

                name:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "DEGRADED",

                connectionType:
                    "REDIS",

                requestRate:
                    "486 op/s",

                latency:
                    "26 ms",
            },
        ],

        downstream:
            [],
    },

    "external-payment": {
        id:
            "external-payment",

        name:
            "External Payment",

        type:
            "EXTERNAL",

        status:
            "UP",

        environment:
            "PROD",

        description:
            "Dịch vụ thanh toán bên ngoài được PAYMENT-SERVICE gọi trong luồng xử lý thanh toán.",

        requestRate:
            "38 req/s",

        errorRate:
            "0,3%",

        avgLatency:
            "286 ms",

        p95:
            "480 ms",

        upstream: [
            {
                id:
                    "payment-service",

                name:
                    "PAYMENT-SERVICE",

                type:
                    "SERVICE",

                status:
                    "DEGRADED",

                connectionType:
                    "HTTPS",

                requestRate:
                    "38 req/s",

                latency:
                    "480 ms",
            },
        ],

        downstream:
            [],
    },
};

export default function AdminTopologyNodeDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        nodeId,
    } = route.params;

    const node =
        NODE_DETAILS[
        nodeId
        ];

    if (!node) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết node"
                    subtitle={
                        nodeId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy node.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const statusConfig =
        getStatusConfig(
            node.status,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết Topology"
                subtitle={
                    node.name
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Identity */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View
                            className={`h-11 w-11 items-center justify-center rounded-lg ${statusConfig.iconContainer}`}
                        >
                            <NodeTypeIcon
                                type={
                                    node.type
                                }
                                color={
                                    statusConfig.iconColor
                                }
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-base font-bold text-text">
                                        {
                                            node.name
                                        }
                                    </Text>

                                    <Text className="mt-1 text-[10px] font-semibold text-text-secondary">
                                        {
                                            node.type
                                        }
                                        {" · "}
                                        {
                                            node.environment
                                        }
                                    </Text>
                                </View>

                                <View
                                    className={`rounded-md px-2 py-1 ${statusConfig.container}`}
                                >
                                    <Text
                                        className={`text-[9px] font-bold ${statusConfig.text}`}
                                    >
                                        {
                                            node.status
                                        }
                                    </Text>
                                </View>
                            </View>

                            <Text className="mt-3 text-xs leading-5 text-text-secondary">
                                {
                                    node.description
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Metrics */}
                <AdminSection
                    title="Hiệu năng"
                    description="Chỉ số hiện tại của node"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTopologyMetricCard
                                title="Request rate"
                                value={
                                    node.requestRate
                                }
                                icon={
                                    Activity
                                }
                            />

                            <AdminTopologyMetricCard
                                title="Error rate"
                                value={
                                    node.errorRate
                                }
                                icon={
                                    Gauge
                                }
                                valueClassName={
                                    node.status ===
                                        "DOWN"
                                        ? "text-danger"
                                        : node.status ===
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
                                    node.avgLatency
                                }
                                icon={
                                    Timer
                                }
                            />

                            <AdminTopologyMetricCard
                                title="p95"
                                value={
                                    node.p95
                                }
                                icon={
                                    Network
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Basic info */}
                <AdminSection
                    title="Thông tin node"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Node ID"
                            value={
                                node.id
                            }
                        />

                        <InfoRow
                            label="Loại"
                            value={
                                node.type
                            }
                        />

                        <InfoRow
                            label="Environment"
                            value={
                                node.environment
                            }
                        />

                        <InfoRow
                            label="Trạng thái"
                            value={
                                node.status
                            }
                        />

                        {node.uptime && (
                            <InfoRow
                                label="Uptime"
                                value={
                                    node.uptime
                                }
                                showDivider={
                                    false
                                }
                            />
                        )}
                    </View>
                </AdminSection>

                {/* Upstream */}
                <AdminSection
                    title="Upstream"
                    description="Thành phần đang gọi vào node này"
                >
                    <RelationList
                        items={
                            node.upstream
                        }
                        emptyText="Không có upstream."
                    />
                </AdminSection>

                {/* Downstream */}
                <AdminSection
                    title="Downstream"
                    description="Thành phần được node này gọi tiếp"
                >
                    <RelationList
                        items={
                            node.downstream
                        }
                        emptyText="Không có downstream."
                    />
                </AdminSection>

                {/* Related monitoring */}
                <AdminSection
                    title="Phân tích liên quan"
                    description="Mở dữ liệu giám sát tương ứng với node"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {node.type ===
                            "GATEWAY" && (
                                <>
                                    <RelatedRow
                                        icon={
                                            Zap
                                        }
                                        title="API Gateway"
                                        description="Route, chất lượng và cơ chế bảo vệ"
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminApiGateway",
                                            );
                                        }}
                                    />

                                    <RelatedRow
                                        icon={
                                            Activity
                                        }
                                        title="API Traffic Analytics"
                                        description="Lưu lượng và hiệu năng API"
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminApiTrafficAnalytics",
                                            );
                                        }}
                                    />
                                </>
                            )}

                        {node.type ===
                            "SERVICE" &&
                            node.serviceName && (
                                <RelatedRow
                                    icon={
                                        Server
                                    }
                                    title="Service Health"
                                    description={
                                        node.serviceName
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminServiceHealth",
                                            {
                                                serviceName:
                                                    node.serviceName,
                                            },
                                        );
                                    }}
                                />
                            )}

                        {node.apiId && (
                            <RelatedRow
                                icon={
                                    Activity
                                }
                                title="API Traffic"
                                description="Hiệu năng endpoint liên quan"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminApiTrafficDetail",
                                        {
                                            apiId:
                                                node.apiId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {(node.type ===
                            "SERVICE" ||
                            node.type ===
                            "GATEWAY") && (
                                <RelatedRow
                                    icon={
                                        Radar
                                    }
                                    title="Distributed Tracing"
                                    description="Trace request liên quan đến node"
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminTracing",
                                        );
                                    }}
                                />
                            )}

                        {node.dependencyId &&
                            node.serviceName && (
                                <RelatedRow
                                    icon={
                                        GitBranch
                                    }
                                    title="Dependency Detail"
                                    description={
                                        node.dependencyId
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminServiceDependencyDetail",
                                            {
                                                serviceName:
                                                    node.serviceName!,
                                                dependencyId:
                                                    node.dependencyId!,
                                            },
                                        );
                                    }}
                                />
                            )}

                        {node.routeId && (
                            <RelatedRow
                                icon={
                                    Network
                                }
                                title="Gateway Route"
                                description={
                                    node.routeId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminGatewayRouteDetail",
                                        {
                                            routeId:
                                                node.routeId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <RelatedRow
                            icon={
                                FileText
                            }
                            title="Application Logs"
                            description={`Log liên quan đến ${node.name}`}
                            showDivider={
                                false
                            }
                            onPress={() => {
                                if (
                                    node.serviceName
                                ) {
                                    navigation.navigate(
                                        "AdminServiceLogs",
                                        {
                                            serviceName:
                                                node.serviceName,
                                        },
                                    );

                                    return;
                                }

                                console.log(
                                    "Open logs:",
                                    node.id,
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function RelationList({
    items,
    emptyText,
}: {
    items:
    RelatedNode[];

    emptyText: string;
}) {
    if (
        items.length ===
        0
    ) {
        return (
            <View className="rounded-lg border border-border bg-white px-4 py-6">
                <Text className="text-center text-xs text-text-secondary">
                    {
                        emptyText
                    }
                </Text>
            </View>
        );
    }

    return (
        <View className="overflow-hidden rounded-lg border border-border bg-white">
            {items.map(
                (
                    item,
                    index,
                ) => (
                    <RelationRow
                        key={
                            item.id
                        }
                        item={
                            item
                        }
                        showDivider={
                            index !==
                            items.length -
                            1
                        }
                    />
                ),
            )}
        </View>
    );
}

function RelationRow({
    item,
    showDivider,
}: {
    item:
    RelatedNode;

    showDivider: boolean;
}) {
    const config =
        getStatusConfig(
            item.status,
        );

    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View
                    className={`h-8 w-8 items-center justify-center rounded-md ${config.iconContainer}`}
                >
                    <NodeTypeIcon
                        type={
                            item.type
                        }
                        color={
                            config.iconColor
                        }
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text
                            numberOfLines={
                                1
                            }
                            className="flex-1 text-xs font-semibold text-text"
                        >
                            {
                                item.name
                            }
                        </Text>

                        <View className="flex-row items-center gap-1.5">
                            <View
                                className={`h-2 w-2 rounded-full ${config.dot}`}
                            />

                            <Text className="text-[8px] font-semibold text-text-secondary">
                                {
                                    item.status
                                }
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-1 text-[9px] text-text-secondary">
                        {
                            item.connectionType
                        }
                    </Text>

                    {(item.requestRate ||
                        item.latency) && (
                            <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                                {item.requestRate && (
                                    <RelationMetric
                                        label="RATE"
                                        value={
                                            item.requestRate
                                        }
                                    />
                                )}

                                {item.latency && (
                                    <RelationMetric
                                        label="P95"
                                        value={
                                            item.latency
                                        }
                                    />
                                )}
                            </View>
                        )}
                </View>
            </View>
        </View>
    );
}

function RelationMetric({
    label,
    value,
}: {
    label: string;

    value: string;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text className="font-semibold text-text">
                {value}
            </Text>
        </Text>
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
                {
                    value
                }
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
                    {
                        title
                    }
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

function NodeTypeIcon({
    type,
    color,
}: {
    type:
    NodeType;

    color: string;
}) {
    const Icon =
        getNodeIcon(
            type,
        );

    return (
        <Icon
            size={16}
            color={
                color
            }
        />
    );
}

function getNodeIcon(
    type:
        NodeType,
): LucideIcon {
    switch (type) {
        case "GATEWAY":
            return Zap;

        case "DATABASE":
            return Database;

        case "CACHE":
            return Boxes;

        case "WEBSOCKET":
            return Network;

        case "EXTERNAL":
            return Network;

        case "CLIENT":
            return Network;

        case "SERVICE":
        default:
            return Server;
    }
}

function getStatusConfig(
    status:
        NodeStatus,
) {
    switch (status) {
        case "UP":
            return {
                container:
                    "bg-emerald-50",

                text:
                    "text-success",

                dot:
                    "bg-success",

                iconContainer:
                    "bg-emerald-50",

                iconColor:
                    "#059669",
            };

        case "DEGRADED":
            return {
                container:
                    "bg-amber-50",

                text:
                    "text-amber-700",

                dot:
                    "bg-amber-500",

                iconContainer:
                    "bg-amber-50",

                iconColor:
                    "#D97706",
            };

        case "DOWN":
            return {
                container:
                    "bg-red-50",

                text:
                    "text-danger",

                dot:
                    "bg-danger",

                iconContainer:
                    "bg-red-50",

                iconColor:
                    "#DC2626",
            };

        default:
            return {
                container:
                    "bg-slate-100",

                text:
                    "text-slate-600",

                dot:
                    "bg-slate-400",

                iconContainer:
                    "bg-sky",

                iconColor:
                    "#587C8D",
            };
    }
}
