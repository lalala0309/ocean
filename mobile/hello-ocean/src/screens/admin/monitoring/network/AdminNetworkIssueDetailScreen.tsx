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
        "AdminNetworkIssueDetail"
    >;

type NetworkIssueSeverity =
    | "INFO"
    | "WARNING"
    | "CRITICAL";

type NetworkIssueStatus =
    | "ACTIVE"
    | "RECOVERED"
    | "ACKNOWLEDGED";

type NetworkIssueType =
    | "BANDWIDTH"
    | "PACKET_LOSS"
    | "TIMEOUT"
    | "TCP_RESET"
    | "CONNECTION_REFUSED"
    | "DNS_FAILURE"
    | "SYN_ANOMALY"
    | "WEBSOCKET_DISCONNECT";

type ObservationPoint = {
    id: string;

    time: string;

    value: string;

    note?: string;

    exceeded: boolean;
};

type NetworkIssueDetail = {
    id: string;

    title: string;

    description: string;

    type:
    NetworkIssueType;

    severity:
    NetworkIssueSeverity;

    status:
    NetworkIssueStatus;

    source: string;

    destination: string;

    sourceAddress?: string;

    destinationAddress?: string;

    detectedAt: string;

    lastSeenAt: string;

    currentValue: string;

    threshold: string;

    latency?: string;

    packetLoss?: string;

    timeoutCount?: number;

    resetCount?: number;

    refusedCount?: number;

    dnsErrorCount?: number;

    synRate?: string;

    handshakeFailureRate?: string;

    networkConnectionId?: string;

    networkNodeId?: string;

    topologyConnectionId?: string;

    traceId?: string;

    serviceName?: string;

    observations:
    ObservationPoint[];

    recommendation: string;
};

const ISSUE_DETAILS: Record<
    string,
    NetworkIssueDetail
> = {
    "issue-bandwidth-auth": {
        id:
            "issue-bandwidth-auth",

        title:
            "Bandwidth AUTH-SERVICE tăng cao",

        description:
            "Băng thông trên machine-b tăng nhanh và vượt ngưỡng theo dõi trong khoảng thời gian gần đây.",

        type:
            "BANDWIDTH",

        severity:
            "WARNING",

        status:
            "ACTIVE",

        source:
            "machine-b",

        destination:
            "AUTH-SERVICE",

        sourceAddress:
            "172.20.10.3",

        destinationAddress:
            "172.20.10.3:8081",

        detectedAt:
            "2 phút trước",

        lastSeenAt:
            "Vừa cập nhật",

        currentValue:
            "82%",

        threshold:
            "80%",

        latency:
            "164 ms",

        packetLoss:
            "2,1%",

        networkConnectionId:
            "net-gateway-auth",

        networkNodeId:
            "node-auth",

        topologyConnectionId:
            "conn-gateway-auth",

        serviceName:
            "AUTH-SERVICE",

        observations: [
            {
                id:
                    "bw-01",

                time:
                    "08:00",

                value:
                    "61%",

                exceeded:
                    false,
            },

            {
                id:
                    "bw-02",

                time:
                    "08:05",

                value:
                    "69%",

                exceeded:
                    false,
            },

            {
                id:
                    "bw-03",

                time:
                    "08:10",

                value:
                    "78%",

                exceeded:
                    false,
            },

            {
                id:
                    "bw-04",

                time:
                    "Hiện tại",

                value:
                    "82%",

                note:
                    "Vượt ngưỡng",

                exceeded:
                    true,
            },
        ],

        recommendation:
            "Tiếp tục theo dõi Network In/Out trên machine-b. Nếu bandwidth tiếp tục tăng hoặc packet loss tăng cùng lúc, cần kiểm tra traffic bất thường và số connection đang mở.",
    },

    "issue-reset-auth": {
        id:
            "issue-reset-auth",

        title:
            "TCP reset tăng",

        description:
            "Số TCP reset trên kết nối API-GATEWAY → AUTH-SERVICE tăng cao hơn mức bình thường.",

        type:
            "TCP_RESET",

        severity:
            "WARNING",

        status:
            "ACTIVE",

        source:
            "API-GATEWAY",

        destination:
            "AUTH-SERVICE",

        sourceAddress:
            "172.20.10.2:8080",

        destinationAddress:
            "172.20.10.3:8081",

        detectedAt:
            "4 phút trước",

        lastSeenAt:
            "1 phút trước",

        currentValue:
            "7 reset",

        threshold:
            "3 reset / 5 phút",

        latency:
            "164 ms",

        packetLoss:
            "2,1%",

        timeoutCount:
            4,

        resetCount:
            7,

        networkConnectionId:
            "net-gateway-auth",

        networkNodeId:
            "node-auth",

        topologyConnectionId:
            "conn-gateway-auth",

        traceId:
            "10fe332cd8",

        serviceName:
            "AUTH-SERVICE",

        observations: [
            {
                id:
                    "reset-01",

                time:
                    "08:00",

                value:
                    "1",

                exceeded:
                    false,
            },

            {
                id:
                    "reset-02",

                time:
                    "08:05",

                value:
                    "2",

                exceeded:
                    false,
            },

            {
                id:
                    "reset-03",

                time:
                    "08:10",

                value:
                    "4",

                note:
                    "Vượt ngưỡng",

                exceeded:
                    true,
            },

            {
                id:
                    "reset-04",

                time:
                    "Hiện tại",

                value:
                    "7",

                note:
                    "Tiếp tục tăng",

                exceeded:
                    true,
            },
        ],

        recommendation:
            "Kiểm tra trạng thái AUTH-SERVICE, socket CLOSE_WAIT, timeout và log kết nối. Nếu reset tiếp tục tăng, đối chiếu Distributed Trace để xác định request nào bị gián đoạn.",
    },

    "issue-dns": {
        id:
            "issue-dns",

        title:
            "DNS lookup thất bại",

        description:
            "Ghi nhận lỗi phân giải DNS khi PAYMENT-SERVICE gọi dịch vụ thanh toán bên ngoài.",

        type:
            "DNS_FAILURE",

        severity:
            "INFO",

        status:
            "RECOVERED",

        source:
            "PAYMENT-SERVICE",

        destination:
            "External Payment",

        sourceAddress:
            "172.20.10.4:8084",

        destinationAddress:
            "External endpoint",

        detectedAt:
            "18 phút trước",

        lastSeenAt:
            "18 phút trước",

        currentValue:
            "1 lỗi",

        threshold:
            "3 lỗi / 5 phút",

        dnsErrorCount:
            1,

        networkNodeId:
            "node-payment",

        serviceName:
            "PAYMENT-SERVICE",

        observations: [
            {
                id:
                    "dns-01",

                time:
                    "07:55",

                value:
                    "0",

                exceeded:
                    false,
            },

            {
                id:
                    "dns-02",

                time:
                    "08:02",

                value:
                    "1",

                note:
                    "DNS failure",

                exceeded:
                    false,
            },

            {
                id:
                    "dns-03",

                time:
                    "Hiện tại",

                value:
                    "0",

                note:
                    "Đã phục hồi",

                exceeded:
                    false,
            },
        ],

        recommendation:
            "Sự cố hiện đã phục hồi. Tiếp tục theo dõi DNS failure và timeout khi PAYMENT-SERVICE gọi endpoint bên ngoài.",
    },

    "issue-syn-gateway": {
        id:
            "issue-syn-gateway",

        title:
            "SYN rate tăng bất thường",

        description:
            "Số SYN tăng cao so với baseline và tỷ lệ handshake thất bại vượt mức theo dõi trong môi trường thử nghiệm.",

        type:
            "SYN_ANOMALY",

        severity:
            "CRITICAL",

        status:
            "ACTIVE",

        source:
            "Unknown clients",

        destination:
            "API-GATEWAY",

        destinationAddress:
            "172.20.10.2:8080",

        detectedAt:
            "1 phút trước",

        lastSeenAt:
            "Vừa cập nhật",

        currentValue:
            "1.840 SYN/s",

        threshold:
            "900 SYN/s",

        synRate:
            "1.840 SYN/s",

        handshakeFailureRate:
            "31,8%",

        networkNodeId:
            "node-gateway",

        serviceName:
            "API-GATEWAY",

        observations: [
            {
                id:
                    "syn-01",

                time:
                    "08:00",

                value:
                    "420 SYN/s",

                exceeded:
                    false,
            },

            {
                id:
                    "syn-02",

                time:
                    "08:05",

                value:
                    "610 SYN/s",

                exceeded:
                    false,
            },

            {
                id:
                    "syn-03",

                time:
                    "08:10",

                value:
                    "1.220 SYN/s",

                note:
                    "Vượt ngưỡng",

                exceeded:
                    true,
            },

            {
                id:
                    "syn-04",

                time:
                    "Hiện tại",

                value:
                    "1.840 SYN/s",

                note:
                    "Handshake fail 31,8%",

                exceeded:
                    true,
            },
        ],

        recommendation:
            "Đây là cảnh báo mô phỏng, không phải kết luận IDS. Kiểm tra access log, số connection, TCP state và nguồn request trước khi xác định nguyên nhân.",
    },
};

export default function AdminNetworkIssueDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        issueId,
    } = route.params;

    const issue =
        ISSUE_DETAILS[
        issueId
        ];

    if (!issue) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết cảnh báo mạng"
                    subtitle={
                        issueId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy cảnh báo mạng.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const severityConfig =
        getSeverityConfig(
            issue.severity,
        );

    const statusConfig =
        getIssueStatusConfig(
            issue.status,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Cảnh báo mạng"
                subtitle={
                    issue.title
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-sm font-medium text-text">
                                {
                                    issue.title
                                }
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    issue.type
                                }
                            </Text>

                            <Text className="mt-3 text-xs leading-5 text-text-secondary">
                                {
                                    issue.description
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${severityConfig.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${severityConfig.text}`}
                            >
                                {
                                    issue.severity
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan cảnh báo"
                    description="Trạng thái và giá trị tại thời điểm phát hiện"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Hiện tại"
                                value={
                                    issue.currentValue
                                }
                                valueClassName={
                                    issue.severity ===
                                        "CRITICAL"
                                        ? "text-danger"
                                        : issue.severity ===
                                            "WARNING"
                                            ? "text-amber-700"
                                            : "text-text"
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Ngưỡng"
                                value={
                                    issue.threshold
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminNetworkMetricCard
                                title="Trạng thái"
                                value={
                                    issue.status
                                }
                                valueClassName={
                                    statusConfig.text
                                }
                            />

                            <AdminNetworkMetricCard
                                title="Phát hiện"
                                value={
                                    issue.detectedAt
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Connection */}
                <AdminSection
                    title="Phạm vi mạng"
                    description="Nguồn và đích liên quan đến cảnh báo"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Source"
                            value={
                                issue.source
                            }
                        />

                        <InfoRow
                            label="Destination"
                            value={
                                issue.destination
                            }
                        />

                        {issue.sourceAddress && (
                            <InfoRow
                                label="Source address"
                                value={
                                    issue.sourceAddress
                                }
                            />
                        )}

                        {issue.destinationAddress && (
                            <InfoRow
                                label="Destination address"
                                value={
                                    issue.destinationAddress
                                }
                            />
                        )}

                        <InfoRow
                            label="Last seen"
                            value={
                                issue.lastSeenAt
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Related metrics */}
                <AdminSection
                    title="Chỉ số liên quan"
                    description="Metrics được ghi nhận cùng cảnh báo"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {issue.latency && (
                            <MetricRow
                                label="Latency"
                                value={
                                    issue.latency
                                }
                            />
                        )}

                        {issue.packetLoss && (
                            <MetricRow
                                label="Packet loss"
                                value={
                                    issue.packetLoss
                                }
                            />
                        )}

                        {issue.timeoutCount !==
                            undefined && (
                                <MetricRow
                                    label="Timeout"
                                    value={String(
                                        issue.timeoutCount,
                                    )}
                                />
                            )}

                        {issue.resetCount !==
                            undefined && (
                                <MetricRow
                                    label="TCP reset"
                                    value={String(
                                        issue.resetCount,
                                    )}
                                />
                            )}

                        {issue.refusedCount !==
                            undefined && (
                                <MetricRow
                                    label="Connection refused"
                                    value={String(
                                        issue.refusedCount,
                                    )}
                                />
                            )}

                        {issue.dnsErrorCount !==
                            undefined && (
                                <MetricRow
                                    label="DNS failure"
                                    value={String(
                                        issue.dnsErrorCount,
                                    )}
                                />
                            )}

                        {issue.synRate && (
                            <MetricRow
                                label="SYN rate"
                                value={
                                    issue.synRate
                                }
                            />
                        )}

                        {issue.handshakeFailureRate && (
                            <MetricRow
                                label="Handshake failure"
                                value={
                                    issue.handshakeFailureRate
                                }
                                showDivider={
                                    false
                                }
                            />
                        )}
                    </View>
                </AdminSection>

                {/* Observation */}
                <AdminSection
                    title="Diễn biến"
                    description="Giá trị theo các mốc gần thời điểm phát hiện"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {issue.observations.map(
                            (
                                item,
                                index,
                            ) => (
                                <ObservationRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        issue
                                            .observations
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Recommendation */}
                <AdminSection
                    title="Khuyến nghị"
                    description="Hướng kiểm tra tiếp theo"
                >
                    <View
                        className={`rounded-lg border p-4 ${issue.severity ===
                            "CRITICAL"
                            ? "border-red-200 bg-red-50"
                            : issue.severity ===
                                "WARNING"
                                ? "border-amber-200 bg-amber-50"
                                : "border-border bg-white"
                            }`}
                    >
                        <Text
                            className={`text-xs leading-5 ${issue.severity ===
                                "CRITICAL"
                                ? "text-red-800"
                                : issue.severity ===
                                    "WARNING"
                                    ? "text-amber-800"
                                    : "text-text-secondary"
                                }`}
                        >
                            {
                                issue.recommendation
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Related navigation */}
                <AdminSection
                    title="Giám sát liên quan"
                    description="Mở dữ liệu để đối chiếu cảnh báo"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {issue.networkConnectionId && (
                            <ActionRow
                                icon={
                                    GitBranch
                                }
                                title="Network Connection"
                                description={`${issue.source} → ${issue.destination}`}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminNetworkConnectionDetail",
                                        {
                                            connectionId:
                                                issue.networkConnectionId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {issue.networkNodeId && (
                            <ActionRow
                                icon={
                                    Server
                                }
                                title="Network Node"
                                description={
                                    issue.destination
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminNetworkNodeDetail",
                                        {
                                            nodeId:
                                                issue.networkNodeId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {issue.topologyConnectionId && (
                            <ActionRow
                                icon={
                                    GitBranch
                                }
                                title="Topology Connection"
                                description="Xem quan hệ service liên quan"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTopologyConnectionDetail",
                                        {
                                            connectionId:
                                                issue.topologyConnectionId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {issue.traceId && (
                            <ActionRow
                                icon={
                                    Radar
                                }
                                title="Distributed Trace"
                                description={
                                    issue.traceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                issue.traceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {issue.serviceName && (
                            <ActionRow
                                icon={
                                    FileText
                                }
                                title="Application Logs"
                                description={`Log của ${issue.serviceName}`}
                                showDivider={
                                    false
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminServiceLogs",
                                        {
                                            serviceName:
                                                issue.serviceName!,
                                        },
                                    );
                                }}
                            />
                        )}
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
                className="max-w-[66%] text-right text-xs font-medium text-text"
            >
                {value}
            </Text>
        </View>
    );
}

function MetricRow({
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
            className={`flex-row items-center justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="text-xs font-medium text-text">
                {value}
            </Text>
        </View>
    );
}

function ObservationRow({
    item,
    showDivider,
}: {
    item:
    ObservationPoint;

    showDivider: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="w-[68px] text-[10px] text-text-secondary">
                {item.time}
            </Text>

            <View className="flex-1">
                <Text
                    className={`text-xs font-medium ${item.exceeded
                        ? "text-amber-700"
                        : "text-text"
                        }`}
                >
                    {item.value}
                </Text>

                {item.note && (
                    <Text className="mt-1 text-[9px] text-text-secondary">
                        {item.note}
                    </Text>
                )}
            </View>

            <View
                className={`h-2 w-2 rounded-full ${item.exceeded
                    ? "bg-amber-500"
                    : "bg-success"
                    }`}
            />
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

function getSeverityConfig(
    severity:
        NetworkIssueSeverity,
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

function getIssueStatusConfig(
    status:
        NetworkIssueStatus,
) {
    if (
        status ===
        "ACTIVE"
    ) {
        return {
            text:
                "text-amber-700",
        };
    }

    if (
        status ===
        "RECOVERED"
    ) {
        return {
            text:
                "text-success",
        };
    }

    return {
        text:
            "text-[#587C8D]",
    };
}
