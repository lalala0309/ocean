import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Cable,
    CircleOff,
    Gauge,
    Network,
    Radio,
    RotateCcw,
    Server,
    ShieldAlert,
    TimerOff,
    TriangleAlert,
    Waves
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminNetworkMetricCard from "../../../../components/admin/monitoring/network/AdminNetworkMetricCard";

import AdminNetworkFilterBar, {
    type NetworkProtocolFilter,
    type NetworkStatusFilter,
    type NetworkTimeRange,
} from "../../../../components/admin/monitoring/network/AdminNetworkFilterBar";

import AdminNetworkNodeItem, {
    type AdminNetworkNodeData,
} from "../../../../components/admin/monitoring/network/AdminNetworkNodeItem";

import AdminNetworkConnectionItem, {
    type AdminNetworkConnectionData,
} from "../../../../components/admin/monitoring/network/AdminNetworkConnectionItem";

import AdminNetworkIssueItem, {
    type AdminNetworkIssueData,
} from "../../../../components/admin/monitoring/network/AdminNetworkIssueItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

// =========================
// HOST TRAFFIC
// =========================

type HostTrafficItem = {
    id: string;

    host: string;

    service: string;

    interfaceName: string;

    networkIn: string;

    networkOut: string;

    packetRate: string;

    bandwidth: string;

    bandwidthPercent: number;

    change: string;

    status:
    | "NORMAL"
    | "WARNING"
    | "CRITICAL";
};

const HOST_TRAFFIC: HostTrafficItem[] = [
    {
        id:
            "traffic-gateway",

        host:
            "machine-a",

        service:
            "API-GATEWAY",

        interfaceName:
            "Wi-Fi",

        networkIn:
            "18,4 Mbps",

        networkOut:
            "11,8 Mbps",

        packetRate:
            "4.820 pkt/s",

        bandwidth:
            "30,2 Mbps",

        bandwidthPercent:
            61,

        change:
            "+12,4%",

        status:
            "NORMAL",
    },

    {
        id:
            "traffic-auth",

        host:
            "machine-b",

        service:
            "AUTH-SERVICE",

        interfaceName:
            "Wi-Fi",

        networkIn:
            "12,6 Mbps",

        networkOut:
            "8,1 Mbps",

        packetRate:
            "3.240 pkt/s",

        bandwidth:
            "20,7 Mbps",

        bandwidthPercent:
            82,

        change:
            "+38,7%",

        status:
            "WARNING",
    },

    {
        id:
            "traffic-payment",

        host:
            "machine-c",

        service:
            "PAYMENT-SERVICE",

        interfaceName:
            "Ethernet",

        networkIn:
            "7,4 Mbps",

        networkOut:
            "5,9 Mbps",

        packetRate:
            "1.960 pkt/s",

        bandwidth:
            "13,3 Mbps",

        bandwidthPercent:
            36,

        change:
            "-4,8%",

        status:
            "NORMAL",
    },
];

// =========================
// NETWORK NODES
// =========================

const NODES: AdminNetworkNodeData[] = [
    {
        id:
            "node-gateway",

        hostname:
            "machine-a",

        ip:
            "172.20.10.2",

        service:
            "API-GATEWAY",

        port:
            8080,

        status:
            "ONLINE",

        latency:
            "4 ms",

        activeConnections:
            142,
    },

    {
        id:
            "node-auth",

        hostname:
            "machine-b",

        ip:
            "172.20.10.3",

        service:
            "AUTH-SERVICE",

        port:
            8081,

        status:
            "DEGRADED",

        latency:
            "164 ms",

        activeConnections:
            186,
    },

    {
        id:
            "node-payment",

        hostname:
            "machine-c",

        ip:
            "172.20.10.4",

        service:
            "PAYMENT-SERVICE",

        port:
            8084,

        status:
            "ONLINE",

        latency:
            "18 ms",

        activeConnections:
            93,
    },
];

// =========================
// CONNECTIONS
// =========================

const CONNECTIONS: AdminNetworkConnectionData[] = [
    {
        id:
            "net-gateway-auth",

        source:
            "API-GATEWAY",

        destination:
            "AUTH-SERVICE",

        sourceAddress:
            "172.20.10.2:8080",

        destinationAddress:
            "172.20.10.3:8081",

        protocol:
            "HTTP",

        status:
            "DEGRADED",

        latency:
            "164 ms",

        packetLoss:
            "2,1%",

        timeoutCount:
            4,

        resetCount:
            7,
    },

    {
        id:
            "net-gateway-payment",

        source:
            "API-GATEWAY",

        destination:
            "PAYMENT-SERVICE",

        sourceAddress:
            "172.20.10.2:8080",

        destinationAddress:
            "172.20.10.4:8084",

        protocol:
            "HTTP",

        status:
            "ESTABLISHED",

        latency:
            "18 ms",

        packetLoss:
            "0,0%",

        timeoutCount:
            0,

        resetCount:
            0,
    },

    {
        id:
            "net-mobile-gateway",

        source:
            "OCEAN-MOBILE",

        destination:
            "API-GATEWAY",

        sourceAddress:
            "Wi-Fi / LAN",

        destinationAddress:
            "172.20.10.2:8080",

        protocol:
            "HTTPS",

        status:
            "ESTABLISHED",

        latency:
            "42 ms",

        packetLoss:
            "0,4%",

        timeoutCount:
            1,

        resetCount:
            0,
    },

    {
        id:
            "net-call-websocket",

        source:
            "OCEAN-MOBILE",

        destination:
            "CALL-SERVICE",

        sourceAddress:
            "Wi-Fi / LAN",

        destinationAddress:
            "172.20.10.5:8095",

        protocol:
            "WEBSOCKET",

        status:
            "ESTABLISHED",

        latency:
            "38 ms",

        packetLoss:
            "0,2%",

        timeoutCount:
            0,

        resetCount:
            1,
    },
];

// =========================
// TCP SOCKET STATES
// =========================

type SocketStateItem = {
    id: string;

    label: string;

    value: number;

    note: string;

    tone:
    | "NORMAL"
    | "WARNING"
    | "DANGER";
};

const SOCKET_STATES: SocketStateItem[] = [
    {
        id:
            "socket-open",

        label:
            "Socket đang mở",

        value:
            486,

        note:
            "+34 trong 1 giờ",

        tone:
            "NORMAL",
    },

    {
        id:
            "socket-established",

        label:
            "ESTABLISHED",

        value:
            318,

        note:
            "65,4% tổng socket",

        tone:
            "NORMAL",
    },

    {
        id:
            "socket-time-wait",

        label:
            "TIME_WAIT",

        value:
            124,

        note:
            "+18,2%",

        tone:
            "WARNING",
    },

    {
        id:
            "socket-close-wait",

        label:
            "CLOSE_WAIT",

        value:
            18,

        note:
            "Cần theo dõi",

        tone:
            "WARNING",
    },
];

// =========================
// CONNECTION ERRORS
// =========================

type ConnectionErrorItem = {
    id: string;

    label: string;

    value: number;

    change: string;

    tone:
    | "NORMAL"
    | "WARNING"
    | "DANGER";
};

const CONNECTION_ERRORS: ConnectionErrorItem[] = [
    {
        id:
            "reset",

        label:
            "TCP Reset",

        value:
            8,

        change:
            "+5 so với giờ trước",

        tone:
            "WARNING",
    },

    {
        id:
            "timeout",

        label:
            "Timeout",

        value:
            5,

        change:
            "+2",

        tone:
            "WARNING",
    },

    {
        id:
            "refused",

        label:
            "Connection refused",

        value:
            2,

        change:
            "Ổn định",

        tone:
            "NORMAL",
    },

    {
        id:
            "dns",

        label:
            "DNS failure",

        value:
            1,

        change:
            "24 giờ",

        tone:
            "NORMAL",
    },
];

// =========================
// NETWORK ISSUES
// =========================

const ISSUES: AdminNetworkIssueData[] = [
    {
        id:
            "issue-bandwidth-auth",

        title:
            "Bandwidth AUTH-SERVICE tăng cao",

        description:
            "Băng thông trên machine-b đạt khoảng 82% ngưỡng theo dõi và tăng nhanh trong khoảng thời gian gần đây.",

        type:
            "PACKET_LOSS",

        severity:
            "WARNING",

        source:
            "machine-b",

        destination:
            "AUTH-SERVICE",

        occurredAt:
            "2 phút trước",
    },

    {
        id:
            "issue-reset-auth",

        title:
            "TCP reset tăng",

        description:
            "Số TCP reset trên kết nối API-GATEWAY → AUTH-SERVICE cao hơn mức bình thường.",

        type:
            "TCP_RESET",

        severity:
            "WARNING",

        source:
            "API-GATEWAY",

        destination:
            "AUTH-SERVICE",

        occurredAt:
            "4 phút trước",
    },

    {
        id:
            "issue-dns",

        title:
            "DNS lookup thất bại",

        description:
            "Ghi nhận một lần phân giải DNS thất bại khi service gọi endpoint ngoài.",

        type:
            "DNS_FAILURE",

        severity:
            "INFO",

        source:
            "PAYMENT-SERVICE",

        destination:
            "External Payment",

        occurredAt:
            "18 phút trước",
    },
];

// =========================
// SYN FLOOD SIGNAL
// =========================

type SynFloodSignal = {
    synRate: string;

    baseline: string;

    failedHandshake: string;

    status:
    | "NORMAL"
    | "SUSPICIOUS";

    detectedAt: string;
};

const SYN_FLOOD_SIGNAL: SynFloodSignal = {
    synRate:
        "1.840 SYN/s",

    baseline:
        "420 SYN/s",

    failedHandshake:
        "31,8%",

    status:
        "SUSPICIOUS",

    detectedAt:
        "1 phút trước",
};

export default function AdminNetworkMonitoringScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        protocol,
        setProtocol,
    ] =
        useState<NetworkProtocolFilter>(
            "ALL",
        );

    const [
        status,
        setStatus,
    ] =
        useState<NetworkStatusFilter>(
            "ALL",
        );

    const [
        timeRange,
        setTimeRange,
    ] =
        useState<NetworkTimeRange>(
            "24H",
        );

    const filteredConnections =
        useMemo(
            () =>
                CONNECTIONS.filter(
                    (item) => {
                        const protocolMatch =
                            protocol ===
                            "ALL" ||
                            item.protocol ===
                            protocol;

                        const statusMatch =
                            status ===
                            "ALL" ||
                            (status ===
                                "HEALTHY" &&
                                item.status ===
                                "ESTABLISHED") ||
                            item.status ===
                            status;

                        return (
                            protocolMatch &&
                            statusMatch
                        );
                    },
                ),
            [
                protocol,
                status,
            ],
        );

    const totalBandwidth =
        "64,2 Mbps";

    const totalPacketRate =
        "10.020 pkt/s";

    const openSockets =
        SOCKET_STATES[0].value;

    const totalErrors =
        CONNECTION_ERRORS.reduce(
            (
                total,
                item,
            ) =>
                total +
                item.value,
            0,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Network Monitoring"
                subtitle="Băng thông, packet, socket và trạng thái kết nối"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Intro */}
                <View className="mb-5">
                    <Text className="text-xl font-semibold text-text">
                        Network Overview
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi lưu lượng mạng,
                        bandwidth, packet, TCP socket
                        và các dấu hiệu kết nối bất
                        thường trong Ocean.
                    </Text>
                </View>

                {/* Main KPI */}
                <AdminSection
                    title="Tổng quan"
                    description={`Chỉ số mạng trong ${timeRange ===
                        "1H"
                        ? "1 giờ"
                        : timeRange ===
                            "24H"
                            ? "24 giờ"
                            : "7 ngày"
                        }`}
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Bandwidth"
                                value={
                                    totalBandwidth
                                }
                                note="In + Out"
                                icon={
                                    Gauge
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Packet rate"
                                value={
                                    totalPacketRate
                                }
                                note="Toàn hệ thống"
                                icon={
                                    Waves
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Open socket"
                                value={String(
                                    openSockets,
                                )}
                                note="TCP / UDP"
                                icon={
                                    Cable
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Connection error"
                                value={String(
                                    totalErrors,
                                )}
                                note="Reset / timeout / refused"
                                icon={
                                    TriangleAlert
                                }
                                valueClassName="text-amber-700"
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Filters */}
                <AdminSection
                    title="Bộ lọc"
                    description="Lọc dữ liệu theo protocol, trạng thái và thời gian"
                >
                    <AdminNetworkFilterBar
                        protocol={
                            protocol
                        }
                        onProtocolChange={
                            setProtocol
                        }
                        status={
                            status
                        }
                        onStatusChange={
                            setStatus
                        }
                        timeRange={
                            timeRange
                        }
                        onTimeRangeChange={
                            setTimeRange
                        }
                    />
                </AdminSection>

                {/* Traffic */}
                <AdminSection
                    title="Network In / Out"
                    description="Lưu lượng theo host và service"
                >
                    <View className="gap-2">
                        {HOST_TRAFFIC.map(
                            (item) => (
                                <HostTrafficCard
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Socket */}
                <AdminSection
                    title="TCP Socket"
                    description="Trạng thái socket đang hoạt động"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {SOCKET_STATES.map(
                            (
                                item,
                                index,
                            ) => (
                                <SocketStateRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        SOCKET_STATES.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Error counters */}
                <AdminSection
                    title="Lỗi kết nối"
                    description="Reset, timeout, refused và DNS"
                >
                    <View className="grid gap-2">
                        <View className="flex-row gap-2">
                            <ConnectionErrorCard
                                item={
                                    CONNECTION_ERRORS[0]
                                }
                            />

                            <ConnectionErrorCard
                                item={
                                    CONNECTION_ERRORS[1]
                                }
                            />
                        </View>

                        <View className="flex-row gap-2">
                            <ConnectionErrorCard
                                item={
                                    CONNECTION_ERRORS[2]
                                }
                            />

                            <ConnectionErrorCard
                                item={
                                    CONNECTION_ERRORS[3]
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* SYN Flood */}
                <AdminSection
                    title="Phát hiện SYN bất thường"
                    description="Cảnh báo mô phỏng dựa trên SYN rate và tỷ lệ handshake thất bại"
                >
                    <SynFloodPanel
                        signal={
                            SYN_FLOOD_SIGNAL
                        }
                    />
                </AdminSection>

                {/* Nodes */}
                <AdminSection
                    title="Host và Service"
                    description="Các node đang cung cấp service trong mạng Ocean"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {NODES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminNetworkNodeItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        NODES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminNetworkNodeDetail",
                                            {
                                                nodeId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Connections */}
                <AdminSection
                    title="Kết nối giữa service"
                    description={`${filteredConnections.length} connection phù hợp với bộ lọc`}
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {filteredConnections.length >
                            0 ? (
                            filteredConnections.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <AdminNetworkConnectionItem
                                        key={
                                            item.id
                                        }
                                        item={
                                            item
                                        }
                                        showDivider={
                                            index !==
                                            filteredConnections.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminNetworkConnectionDetail",
                                                {
                                                    connectionId:
                                                        item.id,
                                                },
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

                {/* Issues */}
                <AdminSection
                    title="Cảnh báo mạng"
                    description="Các tín hiệu vượt ngưỡng hoặc bất thường gần đây"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {ISSUES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminNetworkIssueItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        ISSUES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminNetworkIssueDetail",
                                            {
                                                issueId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Sources */}
                <AdminSection
                    title="Nguồn dữ liệu"
                    description="Nguồn metrics dùng cho Network Monitoring"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <DataSourceRow
                            title="Host Exporter"
                            description="Network interface, packet, socket và TCP states"
                            status="CONNECTED"
                        />

                        <DataSourceRow
                            title="Docker Metrics"
                            description="Network In / Out theo container"
                            status="CONNECTED"
                        />

                        <DataSourceRow
                            title="Micrometer"
                            description="Metrics theo service và request"
                            status="CONNECTED"
                        />

                        <DataSourceRow
                            title="Access Log"
                            description="Timeout, refused và lỗi kết nối ứng dụng"
                            status="PARTIAL"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function HostTrafficCard({
    item,
}: {
    item:
    HostTrafficItem;
}) {
    const warning =
        item.status !==
        "NORMAL";

    return (
        <View
            className={`rounded-lg border bg-white p-4 ${warning
                ? "border-amber-200"
                : "border-border"
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                    <Server
                        size={16}
                        color="#587C8D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {
                                    item.host
                                }
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    item.service
                                }
                                {" · "}
                                {
                                    item.interfaceName
                                }
                            </Text>
                        </View>

                        <Text
                            className={`text-[9px] font-medium ${warning
                                ? "text-amber-700"
                                : "text-success"
                                }`}
                        >
                            {
                                item.change
                            }
                        </Text>
                    </View>

                    <View className="mt-4 flex-row gap-2">
                        <TrafficMetric
                            icon={
                                ArrowDownToLine
                            }
                            label="IN"
                            value={
                                item.networkIn
                            }
                        />

                        <TrafficMetric
                            icon={
                                ArrowUpFromLine
                            }
                            label="OUT"
                            value={
                                item.networkOut
                            }
                        />
                    </View>

                    <View className="mt-3 flex-row gap-4">
                        <Text className="text-[9px] text-text-secondary">
                            Packet{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.packetRate
                                }
                            </Text>
                        </Text>

                        <Text className="text-[9px] text-text-secondary">
                            Tổng{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.bandwidth
                                }
                            </Text>
                        </Text>
                    </View>

                    <View className="mt-3">
                        <View className="mb-1.5 flex-row items-center justify-between">
                            <Text className="text-[8px] text-text-secondary">
                                Bandwidth sử dụng
                            </Text>

                            <Text
                                className={`text-[9px] font-medium ${item.bandwidthPercent >=
                                    80
                                    ? "text-amber-700"
                                    : "text-[#587C8D]"
                                    }`}
                            >
                                {
                                    item.bandwidthPercent
                                }
                                %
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
                </View>
            </View>
        </View>
    );
}

function TrafficMetric({
    icon: Icon,
    label,
    value,
}: {
    icon:
    typeof ArrowDownToLine;

    label: string;

    value: string;
}) {
    return (
        <View className="flex-1 rounded-md bg-background px-3 py-2.5">
            <View className="flex-row items-center gap-1.5">
                <Icon
                    size={12}
                    color="#587C8D"
                />

                <Text className="text-[8px] text-text-secondary">
                    {label}
                </Text>
            </View>

            <Text className="mt-1 text-xs font-medium text-text">
                {value}
            </Text>
        </View>
    );
}

function SocketStateRow({
    item,
    showDivider,
}: {
    item:
    SocketStateItem;

    showDivider: boolean;
}) {
    const Icon =
        item.id ===
            "socket-established"
            ? Radio
            : item.id ===
                "socket-time-wait"
                ? TimerOff
                : item.id ===
                    "socket-close-wait"
                    ? CircleOff
                    : Cable;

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

            <View className="flex-1">
                <Text className="text-xs text-text">
                    {
                        item.label
                    }
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {
                        item.note
                    }
                </Text>
            </View>

            <Text
                className={`text-sm font-semibold ${item.tone ===
                    "DANGER"
                    ? "text-danger"
                    : item.tone ===
                        "WARNING"
                        ? "text-amber-700"
                        : "text-text"
                    }`}
            >
                {
                    item.value
                }
            </Text>
        </View>
    );
}

function ConnectionErrorCard({
    item,
}: {
    item:
    ConnectionErrorItem;
}) {
    const Icon =
        item.id ===
            "reset"
            ? RotateCcw
            : item.id ===
                "timeout"
                ? TimerOff
                : item.id ===
                    "dns"
                    ? Network
                    : CircleOff;

    return (
        <View className="flex-1 rounded-lg border border-border bg-white p-3.5">
            <View className="flex-row items-start justify-between gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-md bg-sky">
                    <Icon
                        size={14}
                        color="#587C8D"
                    />
                </View>

                <Text
                    className={`text-lg font-semibold ${item.tone ===
                        "DANGER"
                        ? "text-danger"
                        : item.tone ===
                            "WARNING"
                            ? "text-amber-700"
                            : "text-text"
                        }`}
                >
                    {
                        item.value
                    }
                </Text>
            </View>

            <Text className="mt-3 text-[10px] font-medium text-text">
                {
                    item.label
                }
            </Text>

            <Text className="mt-1 text-[9px] text-text-secondary">
                {
                    item.change
                }
            </Text>
        </View>
    );
}

function SynFloodPanel({
    signal,
}: {
    signal:
    SynFloodSignal;
}) {
    const suspicious =
        signal.status ===
        "SUSPICIOUS";

    return (
        <View
            className={`rounded-lg border p-4 ${suspicious
                ? "border-amber-200 bg-amber-50"
                : "border-border bg-white"
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View
                    className={`h-10 w-10 items-center justify-center rounded-lg ${suspicious
                        ? "bg-amber-100"
                        : "bg-sky"
                        }`}
                >
                    <ShieldAlert
                        size={18}
                        color={
                            suspicious
                                ? "#D97706"
                                : "#587C8D"
                        }
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                SYN / Handshake Monitor
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                Môi trường thử nghiệm
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${suspicious
                                ? "bg-amber-100"
                                : "bg-emerald-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${suspicious
                                    ? "text-amber-700"
                                    : "text-success"
                                    }`}
                            >
                                {suspicious
                                    ? "SUSPICIOUS"
                                    : "NORMAL"}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-4 gap-2">
                        <SignalRow
                            label="SYN rate"
                            value={
                                signal.synRate
                            }
                        />

                        <SignalRow
                            label="Baseline"
                            value={
                                signal.baseline
                            }
                        />

                        <SignalRow
                            label="Handshake thất bại"
                            value={
                                signal.failedHandshake
                            }
                            warning
                        />
                    </View>

                    <Text className="mt-3 text-[9px] leading-4 text-text-secondary">
                        SYN tăng cao so với baseline
                        kết hợp tỷ lệ handshake thất
                        bại cao. Đây chỉ là tín hiệu
                        cảnh báo mô phỏng, không thay
                        thế IDS/IPS.
                    </Text>

                    <Text className="mt-2 text-[8px] text-text-secondary">
                        Phát hiện{" "}
                        {
                            signal.detectedAt
                        }
                    </Text>
                </View>
            </View>
        </View>
    );
}

function SignalRow({
    label,
    value,
    warning = false,
}: {
    label: string;

    value: string;

    warning?: boolean;
}) {
    return (
        <View className="flex-row items-center justify-between gap-4">
            <Text className="text-[9px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`text-[10px] font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function DataSourceRow({
    title,
    description,
    status,
    showDivider = true,
}: {
    title: string;

    description: string;

    status:
    | "CONNECTED"
    | "PARTIAL";

    showDivider?: boolean;
}) {
    const connected =
        status ===
        "CONNECTED";

    return (
        <View
            className={`flex-row items-start gap-3 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="mt-1">
                <View
                    className={`h-2 w-2 rounded-full ${connected
                        ? "bg-success"
                        : "bg-amber-500"
                        }`}
                />
            </View>

            <View className="flex-1">
                <Text className="text-xs font-medium text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-[9px] leading-4 text-text-secondary">
                    {
                        description
                    }
                </Text>
            </View>

            <Text
                className={`text-[8px] font-medium ${connected
                    ? "text-success"
                    : "text-amber-700"
                    }`}
            >
                {status}
            </Text>
        </View>
    );
}
