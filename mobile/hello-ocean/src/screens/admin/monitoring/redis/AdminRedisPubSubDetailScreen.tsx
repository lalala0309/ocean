import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    ArrowUpRight,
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
        "AdminRedisPubSubDetail"
    >;

type PubSubStatus =
    | "ACTIVE"
    | "IDLE"
    | "DEGRADED";

type SubscriberStatus =
    | "CONNECTED"
    | "RECONNECTING"
    | "DISCONNECTED";

type TrafficPoint = {
    id: string;

    time: string;

    messageRate: string;

    subscribers: number;

    status:
    | "NORMAL"
    | "WARNING";
};

type SubscriberGroup = {
    id: string;

    name: string;

    serviceName: string;

    subscriberCount: number;

    status:
    SubscriberStatus;

    lastSeen: string;
};

type PubSubEvent = {
    id: string;

    title: string;

    description: string;

    occurredAt: string;

    severity:
    | "INFO"
    | "WARNING";
};

type RedisPubSubDetail = {
    id: string;

    channel: string;

    description: string;

    status:
    PubSubStatus;

    subscribers: number;

    messageRate: string;

    messages24h: string;

    peakRate: string;

    averageRate: string;

    reconnectCount: number;

    droppedMessages: number;

    publishErrors: number;

    ownerService: string;

    relatedTraceId?: string;

    traffic:
    TrafficPoint[];

    subscriberGroups:
    SubscriberGroup[];

    events:
    PubSubEvent[];
};

const PUBSUB_DETAILS: Record<
    string,
    RedisPubSubDetail
> = {
    "pubsub-tracking": {
        id:
            "pubsub-tracking",

        channel:
            "ocean:tracking",

        description:
            "Channel phục vụ cập nhật vị trí realtime giữa các thành phần tracking.",

        status:
            "ACTIVE",

        subscribers:
            18,

        messageRate:
            "126 msg/s",

        messages24h:
            "4,8M",

        peakRate:
            "184 msg/s",

        averageRate:
            "92 msg/s",

        reconnectCount:
            3,

        droppedMessages:
            0,

        publishErrors:
            0,

        ownerService:
            "MAP-SERVICE",

        relatedTraceId:
            "9cd842a101",

        traffic: [
            {
                id:
                    "tracking-traffic-01",

                time:
                    "08:00",

                messageRate:
                    "82 msg/s",

                subscribers:
                    17,

                status:
                    "NORMAL",
            },

            {
                id:
                    "tracking-traffic-02",

                time:
                    "08:05",

                messageRate:
                    "104 msg/s",

                subscribers:
                    17,

                status:
                    "NORMAL",
            },

            {
                id:
                    "tracking-traffic-03",

                time:
                    "08:10",

                messageRate:
                    "118 msg/s",

                subscribers:
                    18,

                status:
                    "NORMAL",
            },

            {
                id:
                    "tracking-traffic-04",

                time:
                    "Hiện tại",

                messageRate:
                    "126 msg/s",

                subscribers:
                    18,

                status:
                    "NORMAL",
            },
        ],

        subscriberGroups: [
            {
                id:
                    "tracking-map",

                name:
                    "Map processing",

                serviceName:
                    "MAP-SERVICE",

                subscriberCount:
                    4,

                status:
                    "CONNECTED",

                lastSeen:
                    "Vừa cập nhật",
            },

            {
                id:
                    "tracking-provider",

                name:
                    "Provider realtime",

                serviceName:
                    "PROVIDER-SERVICE",

                subscriberCount:
                    6,

                status:
                    "CONNECTED",

                lastSeen:
                    "2 giây trước",
            },

            {
                id:
                    "tracking-mobile",

                name:
                    "Mobile sessions",

                serviceName:
                    "OCEAN-MOBILE",

                subscriberCount:
                    8,

                status:
                    "CONNECTED",

                lastSeen:
                    "Vừa cập nhật",
            },
        ],

        events: [
            {
                id:
                    "tracking-event-01",

                title:
                    "Message rate tăng",

                description:
                    "Traffic của channel tăng khoảng 24% so với 15 phút trước.",

                occurredAt:
                    "6 phút trước",

                severity:
                    "INFO",
            },

            {
                id:
                    "tracking-event-02",

                title:
                    "Subscriber reconnect",

                description:
                    "Một subscriber thuộc Provider realtime đã reconnect thành công.",

                occurredAt:
                    "14 phút trước",

                severity:
                    "INFO",
            },
        ],
    },

    "pubsub-status": {
        id:
            "pubsub-status",

        channel:
            "ocean:status",

        description:
            "Channel truyền trạng thái online và runtime của user/provider.",

        status:
            "ACTIVE",

        subscribers:
            9,

        messageRate:
            "42 msg/s",

        messages24h:
            "1,6M",

        peakRate:
            "76 msg/s",

        averageRate:
            "34 msg/s",

        reconnectCount:
            1,

        droppedMessages:
            0,

        publishErrors:
            0,

        ownerService:
            "AUTH-SERVICE",

        traffic: [
            {
                id:
                    "status-traffic-01",

                time:
                    "08:00",

                messageRate:
                    "31 msg/s",

                subscribers:
                    9,

                status:
                    "NORMAL",
            },

            {
                id:
                    "status-traffic-02",

                time:
                    "08:10",

                messageRate:
                    "38 msg/s",

                subscribers:
                    9,

                status:
                    "NORMAL",
            },

            {
                id:
                    "status-traffic-03",

                time:
                    "Hiện tại",

                messageRate:
                    "42 msg/s",

                subscribers:
                    9,

                status:
                    "NORMAL",
            },
        ],

        subscriberGroups: [
            {
                id:
                    "status-auth",

                name:
                    "Auth status",

                serviceName:
                    "AUTH-SERVICE",

                subscriberCount:
                    3,

                status:
                    "CONNECTED",

                lastSeen:
                    "Vừa cập nhật",
            },

            {
                id:
                    "status-provider",

                name:
                    "Provider status",

                serviceName:
                    "PROVIDER-SERVICE",

                subscriberCount:
                    3,

                status:
                    "CONNECTED",

                lastSeen:
                    "3 giây trước",
            },

            {
                id:
                    "status-mobile",

                name:
                    "Mobile sessions",

                serviceName:
                    "OCEAN-MOBILE",

                subscriberCount:
                    3,

                status:
                    "CONNECTED",

                lastSeen:
                    "Vừa cập nhật",
            },
        ],

        events:
            [],
    },

    "pubsub-notification": {
        id:
            "pubsub-notification",

        channel:
            "ocean:notification",

        description:
            "Channel truyền các realtime notification event trong Ocean.",

        status:
            "ACTIVE",

        subscribers:
            4,

        messageRate:
            "8 msg/s",

        messages24h:
            "286K",

        peakRate:
            "26 msg/s",

        averageRate:
            "6 msg/s",

        reconnectCount:
            2,

        droppedMessages:
            0,

        publishErrors:
            1,

        ownerService:
            "NOTIFICATION-SERVICE",

        traffic: [
            {
                id:
                    "notification-traffic-01",

                time:
                    "08:00",

                messageRate:
                    "5 msg/s",

                subscribers:
                    4,

                status:
                    "NORMAL",
            },

            {
                id:
                    "notification-traffic-02",

                time:
                    "08:10",

                messageRate:
                    "11 msg/s",

                subscribers:
                    4,

                status:
                    "NORMAL",
            },

            {
                id:
                    "notification-traffic-03",

                time:
                    "Hiện tại",

                messageRate:
                    "8 msg/s",

                subscribers:
                    4,

                status:
                    "NORMAL",
            },
        ],

        subscriberGroups: [
            {
                id:
                    "notification-mobile",

                name:
                    "Mobile notification",

                serviceName:
                    "OCEAN-MOBILE",

                subscriberCount:
                    2,

                status:
                    "CONNECTED",

                lastSeen:
                    "Vừa cập nhật",
            },

            {
                id:
                    "notification-web",

                name:
                    "Web notification",

                serviceName:
                    "OCEAN-WEB",

                subscriberCount:
                    2,

                status:
                    "CONNECTED",

                lastSeen:
                    "4 giây trước",
            },
        ],

        events: [
            {
                id:
                    "notification-event-01",

                title:
                    "Publish error",

                description:
                    "Ghi nhận một publish error nhưng channel đã tiếp tục hoạt động bình thường.",

                occurredAt:
                    "18 phút trước",

                severity:
                    "WARNING",
            },
        ],
    },
};

export default function AdminRedisPubSubDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        channelId,
    } = route.params;

    const channel =
        PUBSUB_DETAILS[
        channelId
        ];

    if (!channel) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Redis Pub/Sub"
                    subtitle={
                        channelId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy Pub/Sub channel.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const statusConfig =
        getStatusConfig(
            channel.status,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Redis Pub/Sub"
                subtitle={
                    channel.channel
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
                                    channel.channel
                                }
                            </Text>

                            <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                                {
                                    channel.description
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
                                    channel.status
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Traffic và subscriber hiện tại"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Subscribers"
                                value={String(
                                    channel.subscribers,
                                )}
                                note="Connected"
                            />

                            <AdminRedisMetricCard
                                title="Message rate"
                                value={
                                    channel.messageRate
                                }
                                note="Current"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="24h messages"
                                value={
                                    channel.messages24h
                                }
                            />

                            <AdminRedisMetricCard
                                title="Peak rate"
                                value={
                                    channel.peakRate
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Channel info */}
                <AdminSection
                    title="Thông tin channel"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Channel"
                            value={
                                channel.channel
                            }
                        />

                        <InfoRow
                            label="Owner service"
                            value={
                                channel.ownerService
                            }
                        />

                        <InfoRow
                            label="Average rate"
                            value={
                                channel.averageRate
                            }
                        />

                        <InfoRow
                            label="Reconnect"
                            value={String(
                                channel.reconnectCount,
                            )}
                        />

                        <InfoRow
                            label="Dropped message"
                            value={String(
                                channel.droppedMessages,
                            )}
                            warning={
                                channel.droppedMessages >
                                0
                            }
                        />

                        <InfoRow
                            label="Publish errors"
                            value={String(
                                channel.publishErrors,
                            )}
                            warning={
                                channel.publishErrors >
                                0
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Traffic history */}
                <AdminSection
                    title="Message Traffic"
                    description="Biến động message rate và subscriber"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {channel.traffic.map(
                            (
                                item,
                                index,
                            ) => (
                                <TrafficRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        channel
                                            .traffic
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Subscriber groups */}
                <AdminSection
                    title="Subscriber Groups"
                    description="Nhóm subscriber đang nhận message từ channel"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {channel.subscriberGroups.map(
                            (
                                item,
                                index,
                            ) => (
                                <SubscriberRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        channel
                                            .subscriberGroups
                                            .length -
                                        1
                                    }
                                    onPress={() => {
                                        if (
                                            item.serviceName ===
                                            "OCEAN-MOBILE" ||
                                            item.serviceName ===
                                            "OCEAN-WEB"
                                        ) {
                                            return;
                                        }

                                        navigation.navigate(
                                            "AdminServiceHealth",
                                            {
                                                serviceName:
                                                    item.serviceName,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Events */}
                <AdminSection
                    title="Sự kiện gần đây"
                    description="Reconnect, message spike và publish error"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {channel.events.length >
                            0 ? (
                            channel.events.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <EventRow
                                        key={
                                            item.id
                                        }
                                        item={
                                            item
                                        }
                                        showDivider={
                                            index !==
                                            channel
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
                                    Không có sự kiện Pub/Sub đáng chú ý.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Safety */}
                <AdminSection
                    title="Giới hạn thao tác"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Channel chỉ được giám sát
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Admin không publish message
                            thủ công, không chỉnh
                            subscriber và không xem nội
                            dung message nhạy cảm trực
                            tiếp trên giao diện.
                        </Text>
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Giám sát liên quan"
                    description="Đối chiếu Pub/Sub với service và trace"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ActionRow
                            icon={
                                Server
                            }
                            title="Service Health"
                            description={
                                channel.ownerService
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            channel.ownerService,
                                    },
                                );
                            }}
                        />

                        {channel.relatedTraceId && (
                            <ActionRow
                                icon={
                                    Radar
                                }
                                title="Distributed Trace"
                                description={
                                    channel.relatedTraceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                channel.relatedTraceId!,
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
                            description={`Log của ${channel.ownerService}`}
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            channel.ownerService,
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
            className={`flex-row items-center justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text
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

function TrafficRow({
    item,
    showDivider,
}: {
    item:
    TrafficPoint;

    showDivider: boolean;
}) {
    const warning =
        item.status ===
        "WARNING";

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
                    className={`text-xs font-medium ${warning
                        ? "text-amber-700"
                        : "text-text"
                        }`}
                >
                    {item.messageRate}
                </Text>
            </View>

            <Text className="mt-1 text-[9px] text-text-secondary">
                Subscriber{" "}
                <Text className="font-medium text-text">
                    {item.subscribers}
                </Text>
            </Text>
        </View>
    );
}

function SubscriberRow({
    item,
    showDivider,
    onPress,
}: {
    item:
    SubscriberGroup;

    showDivider: boolean;

    onPress: () => void;
}) {
    const canNavigate =
        item.serviceName !==
        "OCEAN-MOBILE" &&
        item.serviceName !==
        "OCEAN-WEB";

    const config =
        getSubscriberStatusConfig(
            item.status,
        );

    return (
        <Pressable
            onPress={
                onPress
            }
            disabled={
                !canNavigate
            }
            className={`px-4 py-4 ${canNavigate
                ? "active:bg-cream"
                : ""
                } ${showDivider
                    ? "border-b border-border"
                    : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.name}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    item.serviceName
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {item.status}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row gap-4">
                        <Text className="text-[8px] text-text-secondary">
                            SUBSCRIBER{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.subscriberCount
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            LAST SEEN{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.lastSeen
                                }
                            </Text>
                        </Text>
                    </View>
                </View>

                {canNavigate && (
                    <ArrowUpRight
                        size={15}
                        color="#64748B"
                    />
                )}
            </View>
        </Pressable>
    );
}

function EventRow({
    item,
    showDivider,
}: {
    item:
    PubSubEvent;

    showDivider: boolean;
}) {
    const warning =
        item.severity ===
        "WARNING";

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
                        {item.title}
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
                    className={`rounded-md px-2 py-1 ${warning
                        ? "bg-amber-50"
                        : "bg-sky"
                        }`}
                >
                    <Text
                        className={`text-[8px] font-medium ${warning
                            ? "text-amber-700"
                            : "text-[#587C8D]"
                            }`}
                    >
                        {item.severity}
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
        PubSubStatus,
) {
    if (
        status ===
        "ACTIVE"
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
            "bg-slate-100",

        text:
            "text-slate-600",
    };
}

function getSubscriberStatusConfig(
    status:
        SubscriberStatus,
) {
    if (
        status ===
        "CONNECTED"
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
        "RECONNECTING"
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
