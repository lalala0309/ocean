import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    ArrowUpRight,
    Database,
    FileText,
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

import AdminRedisMetricCard from "../../../../components/admin/monitoring/redis/AdminRedisMetricCard";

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
        "AdminRedisSlowLogDetail"
    >;

type SlowLogSeverity =
    | "WARNING"
    | "CRITICAL";

type LatencyStatus =
    | "NORMAL"
    | "WARNING"
    | "CRITICAL";

type LatencyPoint = {
    id: string;
    time: string;
    duration: string;
    durationMs: number;
    status: LatencyStatus;
};

type SlowLogDetail = {
    id: string;

    command: string;
    namespace: string;
    keyPattern: string;

    severity:
    SlowLogSeverity;

    duration: string;
    durationMs: number;

    threshold: string;
    thresholdMs: number;

    count: number;

    occurredAt: string;
    lastSeenAt: string;

    databaseIndex: number;

    clientService: string;
    clientAddress: string;

    resultSize: string;
    argumentCount: number;

    blockedClients: number;

    estimatedImpact: string;

    namespaceId?: string;
    traceId?: string;
    serviceName?: string;

    latencyHistory:
    LatencyPoint[];

    recommendations:
    string[];
};

const SLOW_LOG_DETAILS: Record<
    string,
    SlowLogDetail
> = {
    "slow-01": {
        id:
            "slow-01",

        command:
            "HGETALL",

        namespace:
            "booking:*",

        keyPattern:
            "booking:runtime:*",

        severity:
            "WARNING",

        duration:
            "18,4 ms",

        durationMs:
            18.4,

        threshold:
            "10 ms",

        thresholdMs:
            10,

        count:
            12,

        occurredAt:
            "3 phút trước",

        lastSeenAt:
            "1 phút trước",

        databaseIndex:
            0,

        clientService:
            "BOOKING-SERVICE",

        clientAddress:
            "172.20.10.4",

        resultSize:
            "186 KB",

        argumentCount:
            2,

        blockedClients:
            0,

        estimatedImpact:
            "Một số request đọc booking cache có thể phản hồi chậm hơn bình thường.",

        namespaceId:
            "booking-runtime",

        traceId:
            "trace-booking-184",

        serviceName:
            "BOOKING-SERVICE",

        latencyHistory: [
            {
                id:
                    "hgetall-01",

                time:
                    "08:00",

                duration:
                    "7,2 ms",

                durationMs:
                    7.2,

                status:
                    "NORMAL",
            },

            {
                id:
                    "hgetall-02",

                time:
                    "08:05",

                duration:
                    "9,8 ms",

                durationMs:
                    9.8,

                status:
                    "NORMAL",
            },

            {
                id:
                    "hgetall-03",

                time:
                    "08:10",

                duration:
                    "13,1 ms",

                durationMs:
                    13.1,

                status:
                    "WARNING",
            },

            {
                id:
                    "hgetall-04",

                time:
                    "Hiện tại",

                duration:
                    "18,4 ms",

                durationMs:
                    18.4,

                status:
                    "WARNING",
            },
        ],

        recommendations: [
            "Kiểm tra kích thước hash thuộc booking:runtime:*.",
            "Hạn chế HGETALL nếu hash chứa nhiều field không cần thiết.",
            "Chỉ lấy các field cần thiết bằng HMGET khi phù hợp.",
            "Đối chiếu trace của BOOKING-SERVICE để xác định ảnh hưởng tới request.",
        ],
    },

    "slow-02": {
        id:
            "slow-02",

        command:
            "ZRANGE",

        namespace:
            "tracking:*",

        keyPattern:
            "tracking:history:*",

        severity:
            "CRITICAL",

        duration:
            "34,6 ms",

        durationMs:
            34.6,

        threshold:
            "10 ms",

        thresholdMs:
            10,

        count:
            4,

        occurredAt:
            "8 phút trước",

        lastSeenAt:
            "2 phút trước",

        databaseIndex:
            0,

        clientService:
            "MAP-SERVICE",

        clientAddress:
            "172.20.10.5",

        resultSize:
            "824 KB",

        argumentCount:
            4,

        blockedClients:
            2,

        estimatedImpact:
            "Truy vấn lịch sử tracking có thể làm tăng Redis latency và ảnh hưởng cập nhật vị trí realtime.",

        namespaceId:
            "tracking",

        traceId:
            "trace-map-346",

        serviceName:
            "MAP-SERVICE",

        latencyHistory: [
            {
                id:
                    "zrange-01",

                time:
                    "08:00",

                duration:
                    "8,4 ms",

                durationMs:
                    8.4,

                status:
                    "NORMAL",
            },

            {
                id:
                    "zrange-02",

                time:
                    "08:05",

                duration:
                    "12,8 ms",

                durationMs:
                    12.8,

                status:
                    "WARNING",
            },

            {
                id:
                    "zrange-03",

                time:
                    "08:10",

                duration:
                    "21,7 ms",

                durationMs:
                    21.7,

                status:
                    "WARNING",
            },

            {
                id:
                    "zrange-04",

                time:
                    "Hiện tại",

                duration:
                    "34,6 ms",

                durationMs:
                    34.6,

                status:
                    "CRITICAL",
            },
        ],

        recommendations: [
            "Kiểm tra số lượng phần tử trong sorted set tracking:history:*.",
            "Giới hạn range trả về thay vì đọc tập dữ liệu quá lớn.",
            "Kiểm tra TTL của dữ liệu tracking history để tránh tích lũy không cần thiết.",
            "Đối chiếu MAP-SERVICE logs và Distributed Trace tại thời điểm latency tăng.",
        ],
    },

    "slow-03": {
        id:
            "slow-03",

        command:
            "SMEMBERS",

        namespace:
            "online:*",

        keyPattern:
            "online:user:*",

        severity:
            "WARNING",

        duration:
            "14,2 ms",

        durationMs:
            14.2,

        threshold:
            "10 ms",

        thresholdMs:
            10,

        count:
            7,

        occurredAt:
            "16 phút trước",

        lastSeenAt:
            "10 phút trước",

        databaseIndex:
            0,

        clientService:
            "AUTH-SERVICE",

        clientAddress:
            "172.20.10.3",

        resultSize:
            "96 KB",

        argumentCount:
            2,

        blockedClients:
            0,

        estimatedImpact:
            "Ảnh hưởng hiện tại thấp nhưng có thể làm tăng thời gian đọc danh sách trạng thái online khi số member tiếp tục tăng.",

        namespaceId:
            "online-users",

        serviceName:
            "AUTH-SERVICE",

        latencyHistory: [
            {
                id:
                    "smembers-01",

                time:
                    "07:50",

                duration:
                    "6,8 ms",

                durationMs:
                    6.8,

                status:
                    "NORMAL",
            },

            {
                id:
                    "smembers-02",

                time:
                    "08:00",

                duration:
                    "8,1 ms",

                durationMs:
                    8.1,

                status:
                    "NORMAL",
            },

            {
                id:
                    "smembers-03",

                time:
                    "08:10",

                duration:
                    "11,7 ms",

                durationMs:
                    11.7,

                status:
                    "WARNING",
            },

            {
                id:
                    "smembers-04",

                time:
                    "Hiện tại",

                duration:
                    "14,2 ms",

                durationMs:
                    14.2,

                status:
                    "WARNING",
            },
        ],

        recommendations: [
            "Kiểm tra cardinality của set online:user:*.",
            "Tránh lấy toàn bộ member nếu nghiệp vụ chỉ cần kiểm tra một user cụ thể.",
            "Theo dõi latency nếu lượng user online tăng.",
        ],
    },
};

export default function AdminRedisSlowLogDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        slowLogId,
    } = route.params;

    const slowLog =
        SLOW_LOG_DETAILS[
        slowLogId
        ];

    if (!slowLog) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Redis Slow Log"
                    subtitle={
                        slowLogId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy Slow Log.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const critical =
        slowLog.severity ===
        "CRITICAL";

    const exceededPercent =
        Math.round(
            (
                slowLog.durationMs /
                slowLog.thresholdMs
            ) *
            100,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Redis Slow Log"
                subtitle={`${slowLog.command} · ${slowLog.namespace}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Header */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-lg font-semibold text-text">
                                {
                                    slowLog.command
                                }
                            </Text>

                            <Text
                                selectable
                                className="mt-1 text-[10px] text-text-secondary"
                            >
                                {
                                    slowLog.keyPattern
                                }
                            </Text>

                            <Text className="mt-3 text-[10px] leading-4 text-text-secondary">
                                {
                                    slowLog.estimatedImpact
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${critical
                                ? "bg-red-50"
                                : "bg-amber-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${critical
                                    ? "text-danger"
                                    : "text-amber-700"
                                    }`}
                            >
                                {
                                    slowLog.severity
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Latency và mức độ vượt ngưỡng"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Duration"
                                value={
                                    slowLog.duration
                                }
                                note="Current latency"
                                valueClassName={
                                    critical
                                        ? "text-danger"
                                        : "text-amber-700"
                                }
                            />

                            <AdminRedisMetricCard
                                title="Threshold"
                                value={
                                    slowLog.threshold
                                }
                                note="Slow Log limit"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Occurrences"
                                value={String(
                                    slowLog.count,
                                )}
                                note="Recent window"
                            />

                            <AdminRedisMetricCard
                                title="Over threshold"
                                value={`${exceededPercent}%`}
                                note="Relative latency"
                                valueClassName={
                                    critical
                                        ? "text-danger"
                                        : "text-amber-700"
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Context */}
                <AdminSection
                    title="Command Context"
                    description="Thông tin kỹ thuật của command"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Command"
                            value={
                                slowLog.command
                            }
                        />

                        <InfoRow
                            label="Namespace"
                            value={
                                slowLog.namespace
                            }
                        />

                        <InfoRow
                            label="Key pattern"
                            value={
                                slowLog.keyPattern
                            }
                        />

                        <InfoRow
                            label="Redis DB"
                            value={`DB ${slowLog.databaseIndex}`}
                        />

                        <InfoRow
                            label="Client service"
                            value={
                                slowLog.clientService
                            }
                        />

                        <InfoRow
                            label="Client address"
                            value={
                                slowLog.clientAddress
                            }
                        />

                        <InfoRow
                            label="Arguments"
                            value={String(
                                slowLog.argumentCount,
                            )}
                        />

                        <InfoRow
                            label="Result size"
                            value={
                                slowLog.resultSize
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Latency */}
                <AdminSection
                    title="Latency History"
                    description="Diễn biến thời gian thực thi command"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {slowLog.latencyHistory.map(
                            (
                                item,
                                index,
                            ) => (
                                <LatencyRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    thresholdMs={
                                        slowLog.thresholdMs
                                    }
                                    showDivider={
                                        index !==
                                        slowLog
                                            .latencyHistory
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Runtime impact */}
                <AdminSection
                    title="Runtime Impact"
                    description="Tín hiệu liên quan tại thời điểm command chậm"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Blocked clients"
                            value={String(
                                slowLog.blockedClients,
                            )}
                            warning={
                                slowLog.blockedClients >
                                0
                            }
                        />

                        <InfoRow
                            label="Last seen"
                            value={
                                slowLog.lastSeenAt
                            }
                        />

                        <InfoRow
                            label="First detected"
                            value={
                                slowLog.occurredAt
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>

                    <View
                        className={`mt-3 rounded-lg border p-4 ${critical
                            ? "border-red-200 bg-red-50"
                            : "border-amber-200 bg-amber-50"
                            }`}
                    >
                        <Text
                            className={`text-[10px] leading-4 ${critical
                                ? "text-red-800"
                                : "text-amber-800"
                                }`}
                        >
                            {
                                slowLog.estimatedImpact
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Recommendations */}
                <AdminSection
                    title="Khuyến nghị"
                    description="Hướng kiểm tra và tối ưu"
                >
                    <View className="rounded-lg border border-border bg-white px-4">
                        {slowLog.recommendations.map(
                            (
                                recommendation,
                                index,
                            ) => (
                                <View
                                    key={`${slowLog.id}-recommendation-${index}`}
                                    className={`flex-row gap-3 py-3.5 ${index !==
                                        slowLog
                                            .recommendations
                                            .length -
                                        1
                                        ? "border-b border-border"
                                        : ""
                                        }`}
                                >
                                    <Text className="text-[10px] text-text-secondary">
                                        {index + 1}.
                                    </Text>

                                    <Text className="flex-1 text-[10px] leading-4 text-text">
                                        {
                                            recommendation
                                        }
                                    </Text>
                                </View>
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Security */}
                <AdminSection
                    title="Dữ liệu được bảo vệ"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Không hiển thị giá trị key
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Slow Log trên Admin chỉ hiển
                            thị command, namespace,
                            pattern và metadata cần thiết.
                            Giá trị token, session hoặc
                            dữ liệu cache nhạy cảm không
                            được hiển thị.
                        </Text>
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Giám sát liên quan"
                    description="Mở dữ liệu liên quan để điều tra"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {slowLog.namespaceId && (
                            <ActionRow
                                icon={
                                    Database
                                }
                                title="Redis Namespace"
                                description={
                                    slowLog.namespace
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminRedisNamespaceDetail",
                                        {
                                            namespaceId:
                                                slowLog.namespaceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {slowLog.serviceName && (
                            <ActionRow
                                icon={
                                    Server
                                }
                                title="Service Health"
                                description={
                                    slowLog.serviceName
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminServiceHealth",
                                        {
                                            serviceName:
                                                slowLog.serviceName!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {slowLog.traceId && (
                            <ActionRow
                                icon={
                                    Radar
                                }
                                title="Distributed Trace"
                                description={
                                    slowLog.traceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                slowLog.traceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {slowLog.serviceName && (
                            <ActionRow
                                icon={
                                    FileText
                                }
                                title="Application Logs"
                                description={`Log của ${slowLog.serviceName}`}
                                showDivider={
                                    false
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminServiceLogs",
                                        {
                                            serviceName:
                                                slowLog.serviceName!,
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
    warning = false,
    showDivider = true,
}: {
    label: string;
    value: string;
    warning?: boolean;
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
                className={`max-w-[65%] text-right text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function LatencyRow({
    item,
    thresholdMs,
    showDivider,
}: {
    item: LatencyPoint;
    thresholdMs: number;
    showDivider: boolean;
}) {
    const config =
        getLatencyConfig(
            item.status,
        );

    const percentage =
        Math.min(
            (
                item.durationMs /
                Math.max(
                    thresholdMs * 4,
                    1,
                )
            ) *
            100,
            100,
        );

    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[10px] text-text-secondary">
                    {item.time}
                </Text>

                <Text
                    className={`text-xs font-medium ${config.text}`}
                >
                    {item.duration}
                </Text>
            </View>

            <View className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sky">
                <View
                    className={`h-full rounded-full ${config.bar}`}
                    style={{
                        width: `${percentage}%`,
                    }}
                />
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
    icon: LucideIcon;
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

function getLatencyConfig(
    status:
        LatencyStatus,
) {
    if (
        status ===
        "CRITICAL"
    ) {
        return {
            text:
                "text-danger",

            bar:
                "bg-danger",
        };
    }

    if (
        status ===
        "WARNING"
    ) {
        return {
            text:
                "text-amber-700",

            bar:
                "bg-amber-500",
        };
    }

    return {
        text:
            "text-success",

        bar:
            "bg-[#587C8D]",
    };
}
