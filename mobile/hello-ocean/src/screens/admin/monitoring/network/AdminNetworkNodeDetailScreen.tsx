import type { RouteProp } from "@react-navigation/native";
import {
    ArrowUpRight,
    FileText,
    Server,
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

import AdminNetworkMetricCard from "../../../../components/admin/monitoring/network/AdminNetworkMetricCard";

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
        "AdminNetworkNodeDetail"
    >;

type NodeStatus =
    | "ONLINE"
    | "DEGRADED"
    | "OFFLINE";

type SocketState = {
    established: number;
    timeWait: number;
    closeWait: number;
    listen: number;
};

type NetworkInterfaceData = {
    name: string;

    networkIn: string;

    networkOut: string;

    packetIn: string;

    packetOut: string;

    bandwidth: string;

    bandwidthPercent: number;

    droppedPackets: number;

    errors: number;
};

type RecentNetworkError = {
    id: string;

    type: string;

    count: number;

    description: string;

    occurredAt: string;
};

type NetworkNodeDetail = {
    id: string;

    hostname: string;

    ip: string;

    serviceName: string;

    port: number;

    environment: string;

    status:
    NodeStatus;

    latency: string;

    packetLoss: string;

    activeConnections: number;

    openSockets: number;

    totalBandwidth: string;

    packetRate: string;

    interfaceData:
    NetworkInterfaceData[];

    sockets:
    SocketState;

    recentErrors:
    RecentNetworkError[];
};

const NODE_DETAILS: Record<
    string,
    NetworkNodeDetail
> = {
    "node-gateway": {
        id:
            "node-gateway",

        hostname:
            "machine-a",

        ip:
            "172.20.10.2",

        serviceName:
            "API-GATEWAY",

        port:
            8080,

        environment:
            "PROD",

        status:
            "ONLINE",

        latency:
            "4 ms",

        packetLoss:
            "0,1%",

        activeConnections:
            142,

        openSockets:
            214,

        totalBandwidth:
            "30,2 Mbps",

        packetRate:
            "4.820 pkt/s",

        interfaceData: [
            {
                name:
                    "Wi-Fi",

                networkIn:
                    "18,4 Mbps",

                networkOut:
                    "11,8 Mbps",

                packetIn:
                    "2.840 pkt/s",

                packetOut:
                    "1.980 pkt/s",

                bandwidth:
                    "30,2 Mbps",

                bandwidthPercent:
                    61,

                droppedPackets:
                    2,

                errors:
                    0,
            },
        ],

        sockets: {
            established:
                142,

            timeWait:
                48,

            closeWait:
                6,

            listen:
                18,
        },

        recentErrors: [
            {
                id:
                    "gw-error-01",

                type:
                    "TIMEOUT",

                count:
                    2,

                description:
                    "Timeout khi kết nối đến AUTH-SERVICE.",

                occurredAt:
                    "14 phút trước",
            },
        ],
    },

    "node-auth": {
        id:
            "node-auth",

        hostname:
            "machine-b",

        ip:
            "172.20.10.3",

        serviceName:
            "AUTH-SERVICE",

        port:
            8081,

        environment:
            "PROD",

        status:
            "DEGRADED",

        latency:
            "164 ms",

        packetLoss:
            "2,1%",

        activeConnections:
            186,

        openSockets:
            268,

        totalBandwidth:
            "20,7 Mbps",

        packetRate:
            "3.240 pkt/s",

        interfaceData: [
            {
                name:
                    "Wi-Fi",

                networkIn:
                    "12,6 Mbps",

                networkOut:
                    "8,1 Mbps",

                packetIn:
                    "1.920 pkt/s",

                packetOut:
                    "1.320 pkt/s",

                bandwidth:
                    "20,7 Mbps",

                bandwidthPercent:
                    82,

                droppedPackets:
                    36,

                errors:
                    7,
            },
        ],

        sockets: {
            established:
                186,

            timeWait:
                58,

            closeWait:
                18,

            listen:
                6,
        },

        recentErrors: [
            {
                id:
                    "auth-error-01",

                type:
                    "TCP_RESET",

                count:
                    7,

                description:
                    "TCP reset tăng trên kết nối đến AUTH-SERVICE.",

                occurredAt:
                    "4 phút trước",
            },

            {
                id:
                    "auth-error-02",

                type:
                    "TIMEOUT",

                count:
                    4,

                description:
                    "Một số request từ API-GATEWAY vượt ngưỡng timeout.",

                occurredAt:
                    "9 phút trước",
            },

            {
                id:
                    "auth-error-03",

                type:
                    "PACKET_DROP",

                count:
                    36,

                description:
                    "Số packet bị drop cao hơn mức bình thường.",

                occurredAt:
                    "12 phút trước",
            },
        ],
    },

    "node-payment": {
        id:
            "node-payment",

        hostname:
            "machine-c",

        ip:
            "172.20.10.4",

        serviceName:
            "PAYMENT-SERVICE",

        port:
            8084,

        environment:
            "PROD",

        status:
            "ONLINE",

        latency:
            "18 ms",

        packetLoss:
            "0,0%",

        activeConnections:
            93,

        openSockets:
            174,

        totalBandwidth:
            "13,3 Mbps",

        packetRate:
            "1.960 pkt/s",

        interfaceData: [
            {
                name:
                    "Ethernet",

                networkIn:
                    "7,4 Mbps",

                networkOut:
                    "5,9 Mbps",

                packetIn:
                    "1.140 pkt/s",

                packetOut:
                    "820 pkt/s",

                bandwidth:
                    "13,3 Mbps",

                bandwidthPercent:
                    36,

                droppedPackets:
                    0,

                errors:
                    0,
            },
        ],

        sockets: {
            established:
                93,

            timeWait:
                31,

            closeWait:
                4,

            listen:
                12,
        },

        recentErrors:
            [],
    },
};

export default function AdminNetworkNodeDetailScreen() {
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
                    title="Chi tiết Network Node"
                    subtitle={
                        nodeId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy network node.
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
                title="Network Node"
                subtitle={
                    node.serviceName
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {
                                    node.serviceName
                                }
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {
                                    node.hostname
                                }
                                {" · "}
                                {
                                    node.environment
                                }
                            </Text>

                            <Text className="mt-3 text-xs text-[#587C8D]">
                                {
                                    node.ip
                                }
                                :
                                {
                                    node.port
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${statusConfig.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${statusConfig.text}`}
                            >
                                {
                                    node.status
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Metrics */}
                <AdminSection
                    title="Tổng quan mạng"
                    description="Chỉ số mạng hiện tại của node"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Bandwidth"
                                value={
                                    node.totalBandwidth
                                }
                                note="In + Out"
                            />

                            <AdminNetworkMetricCard
                                title="Packet rate"
                                value={
                                    node.packetRate
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Latency"
                                value={
                                    node.latency
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Packet loss"
                                value={
                                    node.packetLoss
                                }
                                valueClassName={
                                    node.status ===
                                        "DEGRADED"
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Connection"
                                value={String(
                                    node.activeConnections,
                                )}
                                note="Active"
                            />

                            <AdminNetworkMetricCard
                                title="Open socket"
                                value={String(
                                    node.openSockets,
                                )}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Node info */}
                <AdminSection
                    title="Thông tin node"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Hostname"
                            value={
                                node.hostname
                            }
                        />

                        <InfoRow
                            label="Service"
                            value={
                                node.serviceName
                            }
                        />

                        <InfoRow
                            label="IP"
                            value={
                                node.ip
                            }
                        />

                        <InfoRow
                            label="Port"
                            value={String(
                                node.port,
                            )}
                        />

                        <InfoRow
                            label="Environment"
                            value={
                                node.environment
                            }
                        />

                        <InfoRow
                            label="Status"
                            value={
                                node.status
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Interfaces */}
                <AdminSection
                    title="Network In / Out"
                    description="Traffic theo network interface"
                >
                    <View className="gap-2">
                        {node.interfaceData.map(
                            (
                                item,
                            ) => (
                                <InterfaceCard
                                    key={
                                        item.name
                                    }
                                    item={
                                        item
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* TCP Socket */}
                <AdminSection
                    title="TCP Socket"
                    description="Phân bố trạng thái socket của node"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <SocketRow
                            label="ESTABLISHED"
                            value={
                                node.sockets
                                    .established
                            }
                            note="Kết nối đang hoạt động"
                        />

                        <SocketRow
                            label="TIME_WAIT"
                            value={
                                node.sockets
                                    .timeWait
                            }
                            note="Đang chờ đóng hoàn toàn"
                        />

                        <SocketRow
                            label="CLOSE_WAIT"
                            value={
                                node.sockets
                                    .closeWait
                            }
                            note="Remote đã đóng kết nối"
                            warning={
                                node.sockets
                                    .closeWait >
                                10
                            }
                        />

                        <SocketRow
                            label="LISTEN"
                            value={
                                node.sockets
                                    .listen
                            }
                            note="Socket đang lắng nghe"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Errors */}
                <AdminSection
                    title="Lỗi mạng gần đây"
                    description="Lỗi được ghi nhận trên host hoặc service này"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {node.recentErrors.length >
                            0 ? (
                            node.recentErrors.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <NetworkErrorRow
                                        key={
                                            item.id
                                        }
                                        item={
                                            item
                                        }
                                        showDivider={
                                            index !==
                                            node
                                                .recentErrors
                                                .length -
                                            1
                                        }
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-6">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không có lỗi mạng đáng chú ý.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Giám sát liên quan"
                    description="Mở dữ liệu chi tiết ở các module liên quan"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ActionRow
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

                        <ActionRow
                            icon={
                                FileText
                            }
                            title="Application Logs"
                            description={`Log của ${node.serviceName}`}
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            node.serviceName,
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
                {
                    label
                }
            </Text>

            <Text
                selectable
                className="max-w-[65%] text-right text-xs font-medium text-text"
            >
                {
                    value
                }
            </Text>
        </View>
    );
}

function InterfaceCard({
    item,
}: {
    item:
    NetworkInterfaceData;
}) {
    const warning =
        item.bandwidthPercent >=
        80 ||
        item.droppedPackets >
        10 ||
        item.errors >
        0;

    return (
        <View
            className={`rounded-lg border bg-white p-4 ${warning
                ? "border-amber-200"
                : "border-border"
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <View>
                    <Text className="text-xs font-medium text-text">
                        {
                            item.name
                        }
                    </Text>

                    <Text className="mt-1 text-[9px] text-text-secondary">
                        Network interface
                    </Text>
                </View>

                <Text
                    className={`text-[10px] font-medium ${warning
                        ? "text-amber-700"
                        : "text-success"
                        }`}
                >
                    {
                        item.bandwidthPercent
                    }
                    %
                </Text>
            </View>

            <View className="mt-4 flex-row gap-2">
                <TrafficBlock
                    label="Network In"
                    value={
                        item.networkIn
                    }
                    note={
                        item.packetIn
                    }
                />

                <TrafficBlock
                    label="Network Out"
                    value={
                        item.networkOut
                    }
                    note={
                        item.packetOut
                    }
                />
            </View>

            <View className="mt-3">
                <View className="mb-1.5 flex-row items-center justify-between">
                    <Text className="text-[9px] text-text-secondary">
                        Bandwidth
                    </Text>

                    <Text className="text-[9px] font-medium text-text">
                        {
                            item.bandwidth
                        }
                    </Text>
                </View>

                <View className="h-1.5 overflow-hidden rounded-full bg-sky">
                    <View
                        className={`h-full rounded-full ${item.bandwidthPercent >=
                            80
                            ? "bg-amber-500"
                            : "bg-[#587C8D]"
                            }`}
                        style={{
                            width: `${Math.min(
                                item.bandwidthPercent,
                                100,
                            )}%`,
                        }}
                    />
                </View>
            </View>

            <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                <Text className="text-[9px] text-text-secondary">
                    Dropped{" "}
                    <Text
                        className={`font-medium ${item.droppedPackets >
                            10
                            ? "text-amber-700"
                            : "text-text"
                            }`}
                    >
                        {
                            item.droppedPackets
                        }
                    </Text>
                </Text>

                <Text className="text-[9px] text-text-secondary">
                    Error{" "}
                    <Text
                        className={`font-medium ${item.errors >
                            0
                            ? "text-danger"
                            : "text-text"
                            }`}
                    >
                        {
                            item.errors
                        }
                    </Text>
                </Text>
            </View>
        </View>
    );
}

function TrafficBlock({
    label,
    value,
    note,
}: {
    label: string;

    value: string;

    note: string;
}) {
    return (
        <View className="flex-1 rounded-md bg-background px-3 py-2.5">
            <Text className="text-[8px] text-text-secondary">
                {
                    label
                }
            </Text>

            <Text className="mt-1 text-xs font-medium text-text">
                {
                    value
                }
            </Text>

            <Text className="mt-1 text-[8px] text-text-secondary">
                {
                    note
                }
            </Text>
        </View>
    );
}

function SocketRow({
    label,
    value,
    note,
    warning = false,
    showDivider = true,
}: {
    label: string;

    value: number;

    note: string;

    warning?: boolean;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-xs font-medium text-text">
                    {
                        label
                    }
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {
                        note
                    }
                </Text>
            </View>

            <Text
                className={`text-sm font-semibold ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {
                    value
                }
            </Text>
        </View>
    );
}

function NetworkErrorRow({
    item,
    showDivider,
}: {
    item:
    RecentNetworkError;

    showDivider: boolean;
}) {
    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-xs font-medium text-text">
                        {
                            item.type
                        }
                    </Text>

                    <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                        {
                            item.description
                        }
                    </Text>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {
                            item.occurredAt
                        }
                    </Text>
                </View>

                <View className="rounded-md bg-amber-50 px-2 py-1">
                    <Text className="text-[9px] font-medium text-amber-700">
                        {
                            item.count
                        }
                    </Text>
                </View>
            </View>
        </View>
    );
}

function ActionRow({
    icon: Icon,
    title,
    description,
    showDivider = true,
    onPress,
}: {
    icon:
    typeof Server;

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

function getStatusConfig(
    status:
        NodeStatus,
) {
    if (
        status ===
        "ONLINE"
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
