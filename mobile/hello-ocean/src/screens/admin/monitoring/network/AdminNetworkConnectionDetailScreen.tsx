import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    ArrowUpRight,
    FileText,
    GitBranch,
    Radar,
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
        "AdminNetworkConnectionDetail"
    >;

type ConnectionStatus =
    | "ESTABLISHED"
    | "DEGRADED"
    | "DOWN";

type QualityPoint = {
    id: string;

    time: string;

    latency: string;

    packetLoss: string;

    timeout: number;

    reset: number;
};

type TcpState = {
    established: number;

    timeWait: number;

    closeWait: number;

    synSent: number;

    failedHandshake: number;
};

type ConnectionEvent = {
    id: string;

    type:
    | "LATENCY"
    | "PACKET_LOSS"
    | "TIMEOUT"
    | "TCP_RESET"
    | "REFUSED"
    | "DNS";

    description: string;

    value: string;

    occurredAt: string;

    severity:
    | "INFO"
    | "WARNING"
    | "CRITICAL";
};

type NetworkConnectionDetail = {
    id: string;

    source: string;

    destination: string;

    sourceAddress: string;

    destinationAddress: string;

    protocol: string;

    transport: string;

    status:
    ConnectionStatus;

    latency: string;

    avgLatency: string;

    p95: string;

    p99: string;

    packetLoss: string;

    packetRate: string;

    bandwidth: string;

    timeoutCount: number;

    resetCount: number;

    refusedCount: number;

    dnsErrorCount: number;

    handshakeFailureRate: string;

    sourceService?: string;

    destinationService?: string;

    topologyConnectionId?: string;

    relatedTraceId?: string;

    tcpState:
    TcpState;

    qualityHistory:
    QualityPoint[];

    events:
    ConnectionEvent[];
};

const CONNECTION_DETAILS: Record<
    string,
    NetworkConnectionDetail
> = {
    "net-gateway-auth": {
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

        transport:
            "TCP",

        status:
            "DEGRADED",

        latency:
            "164 ms",

        avgLatency:
            "92 ms",

        p95:
            "164 ms",

        p99:
            "286 ms",

        packetLoss:
            "2,1%",

        packetRate:
            "1.840 pkt/s",

        bandwidth:
            "12,6 Mbps",

        timeoutCount:
            4,

        resetCount:
            7,

        refusedCount:
            1,

        dnsErrorCount:
            0,

        handshakeFailureRate:
            "4,8%",

        sourceService:
            "API-GATEWAY",

        destinationService:
            "AUTH-SERVICE",

        topologyConnectionId:
            "conn-gateway-auth",

        relatedTraceId:
            "10fe332cd8",

        tcpState: {
            established:
                186,

            timeWait:
                58,

            closeWait:
                18,

            synSent:
                12,

            failedHandshake:
                9,
        },

        qualityHistory: [
            {
                id:
                    "quality-01",

                time:
                    "08:00",

                latency:
                    "84 ms",

                packetLoss:
                    "0,3%",

                timeout:
                    0,

                reset:
                    1,
            },

            {
                id:
                    "quality-02",

                time:
                    "08:05",

                latency:
                    "112 ms",

                packetLoss:
                    "0,8%",

                timeout:
                    1,

                reset:
                    2,
            },

            {
                id:
                    "quality-03",

                time:
                    "08:10",

                latency:
                    "148 ms",

                packetLoss:
                    "1,6%",

                timeout:
                    2,

                reset:
                    4,
            },

            {
                id:
                    "quality-04",

                time:
                    "Hiện tại",

                latency:
                    "164 ms",

                packetLoss:
                    "2,1%",

                timeout:
                    4,

                reset:
                    7,
            },
        ],

        events: [
            {
                id:
                    "event-auth-latency",

                type:
                    "LATENCY",

                description:
                    "Latency vượt ngưỡng theo dõi trên kết nối đến AUTH-SERVICE.",

                value:
                    "164 ms",

                occurredAt:
                    "4 phút trước",

                severity:
                    "WARNING",
            },

            {
                id:
                    "event-auth-reset",

                type:
                    "TCP_RESET",

                description:
                    "Số TCP reset tăng nhanh so với khoảng thời gian trước.",

                value:
                    "7 reset",

                occurredAt:
                    "6 phút trước",

                severity:
                    "WARNING",
            },

            {
                id:
                    "event-auth-loss",

                type:
                    "PACKET_LOSS",

                description:
                    "Packet loss vượt mức bình thường trên đường truyền.",

                value:
                    "2,1%",

                occurredAt:
                    "8 phút trước",

                severity:
                    "WARNING",
            },
        ],
    },

    "net-gateway-payment": {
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

        transport:
            "TCP",

        status:
            "ESTABLISHED",

        latency:
            "18 ms",

        avgLatency:
            "14 ms",

        p95:
            "22 ms",

        p99:
            "31 ms",

        packetLoss:
            "0,0%",

        packetRate:
            "920 pkt/s",

        bandwidth:
            "7,2 Mbps",

        timeoutCount:
            0,

        resetCount:
            0,

        refusedCount:
            0,

        dnsErrorCount:
            0,

        handshakeFailureRate:
            "0,1%",

        sourceService:
            "API-GATEWAY",

        destinationService:
            "PAYMENT-SERVICE",

        topologyConnectionId:
            "conn-payment-external",

        tcpState: {
            established:
                93,

            timeWait:
                31,

            closeWait:
                4,

            synSent:
                2,

            failedHandshake:
                0,
        },

        qualityHistory: [
            {
                id:
                    "quality-pay-01",

                time:
                    "08:00",

                latency:
                    "16 ms",

                packetLoss:
                    "0,0%",

                timeout:
                    0,

                reset:
                    0,
            },

            {
                id:
                    "quality-pay-02",

                time:
                    "Hiện tại",

                latency:
                    "18 ms",

                packetLoss:
                    "0,0%",

                timeout:
                    0,

                reset:
                    0,
            },
        ],

        events:
            [],
    },

    "net-mobile-gateway": {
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

        transport:
            "TCP",

        status:
            "ESTABLISHED",

        latency:
            "42 ms",

        avgLatency:
            "36 ms",

        p95:
            "54 ms",

        p99:
            "78 ms",

        packetLoss:
            "0,4%",

        packetRate:
            "1.240 pkt/s",

        bandwidth:
            "9,8 Mbps",

        timeoutCount:
            1,

        resetCount:
            0,

        refusedCount:
            0,

        dnsErrorCount:
            0,

        handshakeFailureRate:
            "0,4%",

        destinationService:
            "API-GATEWAY",

        tcpState: {
            established:
                128,

            timeWait:
                26,

            closeWait:
                2,

            synSent:
                4,

            failedHandshake:
                1,
        },

        qualityHistory: [
            {
                id:
                    "quality-mobile-01",

                time:
                    "08:00",

                latency:
                    "38 ms",

                packetLoss:
                    "0,2%",

                timeout:
                    0,

                reset:
                    0,
            },

            {
                id:
                    "quality-mobile-02",

                time:
                    "Hiện tại",

                latency:
                    "42 ms",

                packetLoss:
                    "0,4%",

                timeout:
                    1,

                reset:
                    0,
            },
        ],

        events:
            [],
    },

    "net-call-websocket": {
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
            "WebSocket",

        transport:
            "TCP",

        status:
            "ESTABLISHED",

        latency:
            "38 ms",

        avgLatency:
            "31 ms",

        p95:
            "49 ms",

        p99:
            "68 ms",

        packetLoss:
            "0,2%",

        packetRate:
            "780 pkt/s",

        bandwidth:
            "4,4 Mbps",

        timeoutCount:
            0,

        resetCount:
            1,

        refusedCount:
            0,

        dnsErrorCount:
            0,

        handshakeFailureRate:
            "0,2%",

        destinationService:
            "CALL-SERVICE",

        tcpState: {
            established:
                64,

            timeWait:
                9,

            closeWait:
                1,

            synSent:
                1,

            failedHandshake:
                0,
        },

        qualityHistory: [
            {
                id:
                    "quality-call-01",

                time:
                    "08:00",

                latency:
                    "34 ms",

                packetLoss:
                    "0,1%",

                timeout:
                    0,

                reset:
                    0,
            },

            {
                id:
                    "quality-call-02",

                time:
                    "Hiện tại",

                latency:
                    "38 ms",

                packetLoss:
                    "0,2%",

                timeout:
                    0,

                reset:
                    1,
            },
        ],

        events: [
            {
                id:
                    "event-call-reset",

                type:
                    "TCP_RESET",

                description:
                    "Ghi nhận một lần reset trên phiên WebSocket.",

                value:
                    "1 reset",

                occurredAt:
                    "21 phút trước",

                severity:
                    "INFO",
            },
        ],
    },
};

export default function AdminNetworkConnectionDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        connectionId,
    } = route.params;

    const connection =
        CONNECTION_DETAILS[
        connectionId
        ];

    if (!connection) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết kết nối"
                    subtitle={
                        connectionId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy kết nối mạng.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const statusConfig =
        getStatusConfig(
            connection.status,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Network Connection"
                subtitle={`${connection.source} → ${connection.destination}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-sm font-medium text-text">
                                {
                                    connection.source
                                }
                            </Text>

                            <Text className="my-1 text-[10px] text-[#587C8D]">
                                ↓
                            </Text>

                            <Text className="text-sm font-medium text-text">
                                {
                                    connection.destination
                                }
                            </Text>

                            <Text className="mt-3 text-[10px] text-text-secondary">
                                {
                                    connection.protocol
                                }
                                {" / "}
                                {
                                    connection.transport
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
                                    connection.status
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Addresses */}
                <AdminSection
                    title="Endpoint"
                    description="Thông tin hai đầu kết nối"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Source"
                            value={
                                connection.sourceAddress
                            }
                        />

                        <InfoRow
                            label="Destination"
                            value={
                                connection.destinationAddress
                            }
                        />

                        <InfoRow
                            label="Protocol"
                            value={
                                connection.protocol
                            }
                        />

                        <InfoRow
                            label="Transport"
                            value={
                                connection.transport
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Main metrics */}
                <AdminSection
                    title="Chất lượng kết nối"
                    description="Latency, packet, bandwidth và lỗi"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Latency"
                                value={
                                    connection.latency
                                }
                                valueClassName={
                                    connection.status ===
                                        "DEGRADED"
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Packet loss"
                                value={
                                    connection.packetLoss
                                }
                                valueClassName={
                                    connection.status ===
                                        "DEGRADED"
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Packet rate"
                                value={
                                    connection.packetRate
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Bandwidth"
                                value={
                                    connection.bandwidth
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="p95"
                                value={
                                    connection.p95
                                }
                            />

                            <AdminNetworkMetricCard
                                title="p99"
                                value={
                                    connection.p99
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Errors */}
                <AdminSection
                    title="Lỗi kết nối"
                    description="Số lỗi trong khoảng thời gian theo dõi"
                >
                    <View className="grid gap-2">
                        <View className="flex-row gap-2">
                            <ErrorCard
                                label="Timeout"
                                value={
                                    connection.timeoutCount
                                }
                                warning={
                                    connection.timeoutCount >
                                    0
                                }
                            />

                            <ErrorCard
                                label="TCP Reset"
                                value={
                                    connection.resetCount
                                }
                                warning={
                                    connection.resetCount >
                                    0
                                }
                            />
                        </View>

                        <View className="flex-row gap-2">
                            <ErrorCard
                                label="Refused"
                                value={
                                    connection.refusedCount
                                }
                                warning={
                                    connection.refusedCount >
                                    0
                                }
                            />

                            <ErrorCard
                                label="DNS Error"
                                value={
                                    connection.dnsErrorCount
                                }
                                warning={
                                    connection.dnsErrorCount >
                                    0
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* TCP state */}
                <AdminSection
                    title="TCP State"
                    description="Phân bố trạng thái kết nối TCP"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <TcpStateRow
                            label="ESTABLISHED"
                            value={
                                connection.tcpState
                                    .established
                            }
                            note="Kết nối đang hoạt động"
                        />

                        <TcpStateRow
                            label="TIME_WAIT"
                            value={
                                connection.tcpState
                                    .timeWait
                            }
                            note="Đang chờ đóng"
                        />

                        <TcpStateRow
                            label="CLOSE_WAIT"
                            value={
                                connection.tcpState
                                    .closeWait
                            }
                            note="Remote đã đóng kết nối"
                            warning={
                                connection.tcpState
                                    .closeWait >
                                10
                            }
                        />

                        <TcpStateRow
                            label="SYN_SENT"
                            value={
                                connection.tcpState
                                    .synSent
                            }
                            note="Đang chờ handshake"
                        />

                        <TcpStateRow
                            label="Handshake failed"
                            value={
                                connection.tcpState
                                    .failedHandshake
                            }
                            note={`Tỷ lệ ${connection.handshakeFailureRate}`}
                            warning={
                                connection.tcpState
                                    .failedHandshake >
                                5
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Quality history */}
                <AdminSection
                    title="Lịch sử chất lượng"
                    description="Biến động gần đây của connection"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {connection.qualityHistory.map(
                            (
                                item,
                                index,
                            ) => (
                                <QualityHistoryRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        connection
                                            .qualityHistory
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Network events */}
                <AdminSection
                    title="Sự kiện gần đây"
                    description="Các tín hiệu bất thường trên connection"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {connection.events.length >
                            0 ? (
                            connection.events.map(
                                (
                                    event,
                                    index,
                                ) => (
                                    <ConnectionEventRow
                                        key={
                                            event.id
                                        }
                                        item={
                                            event
                                        }
                                        showDivider={
                                            index !==
                                            connection
                                                .events
                                                .length -
                                            1
                                        }
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-6">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không có sự kiện mạng đáng chú ý.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Giám sát liên quan"
                    description="Mở dữ liệu liên quan đến connection"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {connection.topologyConnectionId && (
                            <ActionRow
                                icon={
                                    GitBranch
                                }
                                title="Topology Connection"
                                description={`${connection.source} → ${connection.destination}`}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTopologyConnectionDetail",
                                        {
                                            connectionId:
                                                connection.topologyConnectionId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {connection.sourceService && (
                            <ActionRow
                                icon={
                                    Server
                                }
                                title="Service Health · Source"
                                description={
                                    connection.sourceService
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminServiceHealth",
                                        {
                                            serviceName:
                                                connection.sourceService,
                                        },
                                    );
                                }}
                            />
                        )}

                        {connection.destinationService && (
                            <ActionRow
                                icon={
                                    Server
                                }
                                title="Service Health · Destination"
                                description={
                                    connection.destinationService
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminServiceHealth",
                                        {
                                            serviceName:
                                                connection.destinationService,
                                        },
                                    );
                                }}
                            />
                        )}

                        {connection.relatedTraceId && (
                            <ActionRow
                                icon={
                                    Radar
                                }
                                title="Distributed Trace"
                                description={
                                    connection.relatedTraceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                connection.relatedTraceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <ActionRow
                            icon={
                                FileText
                            }
                            title="Application Logs"
                            description="Đối chiếu lỗi mạng với application log"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                const serviceName =
                                    connection.destinationService ??
                                    connection.sourceService;

                                if (
                                    !serviceName
                                ) {
                                    return;
                                }

                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName,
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
                {label}
            </Text>

            <Text
                selectable
                className="max-w-[68%] text-right text-xs font-medium text-text"
            >
                {value}
            </Text>
        </View>
    );
}

function ErrorCard({
    label,
    value,
    warning,
}: {
    label: string;

    value: number;

    warning: boolean;
}) {
    return (
        <View className="flex-1 rounded-lg border border-border bg-white p-3.5">
            <Text className="text-[9px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-2 text-lg font-semibold ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function TcpStateRow({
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
                    {label}
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {note}
                </Text>
            </View>

            <Text
                className={`text-sm font-semibold ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function QualityHistoryRow({
    item,
    showDivider,
}: {
    item:
    QualityPoint;

    showDivider: boolean;
}) {
    const warning =
        item.timeout >
        0 ||
        item.reset >
        0 ||
        parseFloat(
            item.packetLoss.replace(
                ",",
                ".",
            ),
        ) >
        1;

    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[10px] font-medium text-text">
                    {item.time}
                </Text>

                <Text
                    className={`text-[9px] font-medium ${warning
                        ? "text-amber-700"
                        : "text-success"
                        }`}
                >
                    {warning
                        ? "Có bất thường"
                        : "Ổn định"}
                </Text>
            </View>

            <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                <HistoryMetric
                    label="Latency"
                    value={
                        item.latency
                    }
                />

                <HistoryMetric
                    label="Loss"
                    value={
                        item.packetLoss
                    }
                />

                <HistoryMetric
                    label="Timeout"
                    value={String(
                        item.timeout,
                    )}
                />

                <HistoryMetric
                    label="Reset"
                    value={String(
                        item.reset,
                    )}
                />
            </View>
        </View>
    );
}

function HistoryMetric({
    label,
    value,
}: {
    label: string;

    value: string;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text className="font-medium text-text">
                {value}
            </Text>
        </Text>
    );
}

function ConnectionEventRow({
    item,
    showDivider,
}: {
    item:
    ConnectionEvent;

    showDivider: boolean;
}) {
    const config =
        getSeverityConfig(
            item.severity,
        );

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
                        {item.type}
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

                <View
                    className={`rounded-md px-2 py-1 ${config.container}`}
                >
                    <Text
                        className={`text-[8px] font-medium ${config.text}`}
                    >
                        {item.value}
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

function getStatusConfig(
    status:
        ConnectionStatus,
) {
    if (
        status ===
        "ESTABLISHED"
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

function getSeverityConfig(
    severity:
        ConnectionEvent["severity"],
) {
    if (
        severity ===
        "CRITICAL"
    ) {
        return {
            container:
                "bg-red-50",

            text:
                "text-danger",
        };
    }

    if (
        severity ===
        "WARNING"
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
            "bg-sky",

        text:
            "text-[#587C8D]",
    };
}
