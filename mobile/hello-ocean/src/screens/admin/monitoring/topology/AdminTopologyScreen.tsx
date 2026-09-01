import {
    AlertTriangle,
    GitBranch,
    Network,
    Server,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";
import AdminTopologyDataSourceItem, {
    type TopologyDataSourceItemData,
} from "../../../../components/admin/monitoring/topology/AdminTopologyDataSourceItem";
import AdminLayout from "../../../../layouts/AdminLayout";

import AdminTopologyConnectionItem, {
    type TopologyConnectionData,
} from "../../../../components/admin/monitoring/topology/AdminTopologyConnectionItem";

import AdminTopologyFilterBar, {
    type TopologyCommunicationType,
    type TopologyEnvironment,
    type TopologyTimeRange,
} from "../../../../components/admin/monitoring/topology/AdminTopologyFilterBar";

import AdminTopologyGraph from "../../../../components/admin/monitoring/topology/AdminTopologyGraph";

import AdminTopologyMetricCard from "../../../../components/admin/monitoring/topology/AdminTopologyMetricCard";

import type {
    TopologyNodeData,
} from "../../../../components/admin/monitoring/topology/AdminTopologyNode";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp = NativeStackNavigationProp<AdminStackParamList>;

const DATA_SOURCES: TopologyDataSourceItemData[] = [
    {
        id: "eureka",
        name: "Eureka",
        description:
            "Service discovery và trạng thái đăng ký của các microservice.",
        status: "CONNECTED",
        lastUpdated: "8 giây trước",
        detail: "12 service",
    },
    {
        id: "opentelemetry",
        name: "OpenTelemetry",
        description:
            "Trace và quan hệ service-to-service dùng để dựng topology.",
        status: "CONNECTED",
        lastUpdated: "3 giây trước",
        detail: "1.842 trace",
    },
    {
        id: "prometheus",
        name: "Micrometer / Prometheus",
        description:
            "Request rate, error rate, latency và các metrics runtime.",
        status: "CONNECTED",
        lastUpdated: "5 giây trước",
        detail: "Metrics healthy",
    },
    {
        id: "runtime-monitoring",
        name: "Runtime Monitoring",
        description:
            "Trạng thái Redis, Database và dependency của service.",
        status: "PARTIAL",
        lastUpdated: "12 giây trước",
        detail: "1 dependency degraded",
    },
];

const CONNECTIONS: TopologyConnectionData[] = [
    {
        id:
            "conn-booking-payment",

        source:
            "BOOKING-SERVICE",

        destination:
            "PAYMENT-SERVICE",

        protocol:
            "HTTP",

        requestRate:
            "162 req/s",

        errorRate:
            "2,8%",

        latency:
            "420 ms",

        status:
            "DEGRADED",
    },

    {
        id:
            "conn-payment-mysql",

        source:
            "PAYMENT-SERVICE",

        destination:
            "MySQL payment_db",

        protocol:
            "DATABASE",

        requestRate:
            "148 op/s",

        errorRate:
            "0,8%",

        latency:
            "210 ms",

        status:
            "DEGRADED",
    },

    {
        id:
            "conn-payment-redis",

        source:
            "PAYMENT-SERVICE",

        destination:
            "Redis",

        protocol:
            "REDIS",

        requestRate:
            "486 op/s",

        errorRate:
            "0,1%",

        latency:
            "26 ms",

        status:
            "UP",
    },

    {
        id:
            "conn-gateway-auth",

        source:
            "API-GATEWAY",

        destination:
            "AUTH-SERVICE",

        protocol:
            "HTTP",

        requestRate:
            "284 req/s",

        errorRate:
            "1,2%",

        latency:
            "178 ms",

        status:
            "UP",
    },

    {
        id:
            "conn-gateway-booking",

        source:
            "API-GATEWAY",

        destination:
            "BOOKING-SERVICE",

        protocol:
            "HTTP",

        requestRate:
            "216 req/s",

        errorRate:
            "0,9%",

        latency:
            "214 ms",

        status:
            "UP",
    },

    {
        id:
            "conn-payment-external",

        source:
            "PAYMENT-SERVICE",

        destination:
            "External Payment",

        protocol:
            "EXTERNAL",

        requestRate:
            "38 req/s",

        errorRate:
            "0,3%",

        latency:
            "480 ms",

        status:
            "UP",
    },
];

export default function AdminTopologyScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        environment,
        setEnvironment,
    ] =
        useState<TopologyEnvironment>(
            "PROD",
        );

    const [
        timeRange,
        setTimeRange,
    ] =
        useState<TopologyTimeRange>(
            "24H",
        );

    const [
        communicationType,
        setCommunicationType,
    ] =
        useState<TopologyCommunicationType>(
            "ALL",
        );

    const visibleConnections =
        CONNECTIONS.filter(
            (connection) => {
                if (
                    communicationType ===
                    "ALL"
                ) {
                    return true;
                }

                return (
                    connection.protocol ===
                    communicationType
                );
            },
        );

    const degradedConnections =
        visibleConnections.filter(
            (connection) =>
                connection.status ===
                "DEGRADED",
        ).length;

    const downConnections =
        visibleConnections.filter(
            (connection) =>
                connection.status ===
                "DOWN",
        ).length;

    const handleNodePress = (
        node:
            TopologyNodeData,
    ) => {
        navigation.navigate(
            "AdminTopologyNodeDetail",
            {
                nodeId:
                    node.id,
            },
        );
    };

    const handleConnectionPress = (
        connection:
            TopologyConnectionData,
    ) => {
        navigation.navigate(
            "AdminTopologyConnectionDetail",
            {
                connectionId:
                    connection.id,
            },
        );
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Topology Dashboard"
                subtitle="Sơ đồ giao tiếp và trạng thái hệ thống Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Intro */}
                <View className="mb-5">
                    <Text className="text-xl font-bold text-text">
                        Service Topology
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi cấu trúc service,
                        dependency và lưu lượng giao
                        tiếp thực tế giữa các thành
                        phần trong Ocean.
                    </Text>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Trạng thái topology trong khoảng thời gian đã chọn"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTopologyMetricCard
                                title="Node"
                                value="12"
                                note="Service level"
                                icon={
                                    Server
                                }
                            />

                            <AdminTopologyMetricCard
                                title="Kết nối"
                                value={String(
                                    visibleConnections.length,
                                )}
                                note="Theo bộ lọc"
                                icon={
                                    GitBranch
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTopologyMetricCard
                                title="Degraded"
                                value={String(
                                    degradedConnections,
                                )}
                                note="Cần theo dõi"
                                icon={
                                    AlertTriangle
                                }
                                valueClassName="text-amber-700"
                            />

                            <AdminTopologyMetricCard
                                title="Error edge"
                                value={String(
                                    downConnections,
                                )}
                                note="Kết nối lỗi"
                                icon={
                                    Network
                                }
                                valueClassName={
                                    downConnections >
                                        0
                                        ? "text-danger"
                                        : "text-text"
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Filters */}
                <AdminSection
                    title="Bộ lọc"
                    description="Giới hạn topology theo môi trường, thời gian và loại giao tiếp"
                >
                    <AdminTopologyFilterBar
                        environment={
                            environment
                        }
                        onEnvironmentChange={
                            setEnvironment
                        }
                        timeRange={
                            timeRange
                        }
                        onTimeRangeChange={
                            setTimeRange
                        }
                        communicationType={
                            communicationType
                        }
                        onCommunicationTypeChange={
                            setCommunicationType
                        }
                        onOpenAdvancedFilters={() => {
                            console.log(
                                "Open topology advanced filters",
                            );
                        }}
                    />
                </AdminSection>

                {/* Service map */}
                <AdminSection
                    title="Service Map"
                    description="Quan hệ giao tiếp mức service từ traffic và trace thực tế"
                >
                    <AdminTopologyGraph
                        onPressNode={
                            handleNodePress
                        }
                    />
                </AdminSection>

                {/* Important connections */}
                <AdminSection
                    title="Kết nối đáng chú ý"
                    description="Request rate, error rate và latency của các connection"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {visibleConnections.length >
                            0 ? (
                            visibleConnections.map(
                                (
                                    connection,
                                    index,
                                ) => (
                                    <AdminTopologyConnectionItem
                                        key={
                                            connection.id
                                        }
                                        connection={
                                            connection
                                        }
                                        showDivider={
                                            index !==
                                            visibleConnections.length -
                                            1
                                        }
                                        onPress={() => {
                                            handleConnectionPress(
                                                connection,
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-8">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không có kết nối phù
                                    hợp với bộ lọc hiện
                                    tại.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Data sources */}
                <AdminSection
                    title="Nguồn dữ liệu"
                    description="Trạng thái các nguồn dùng để dựng Service Topology"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {DATA_SOURCES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminTopologyDataSourceItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        DATA_SOURCES.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
