import {
    Text,
    View,
} from "react-native";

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

import AdminRedisMetricCard from "../../../../components/admin/monitoring/redis/AdminRedisMetricCard";

import AdminRedisNamespaceItem, {
    type AdminRedisNamespaceData,
} from "../../../../components/admin/monitoring/redis/AdminRedisNamespaceItem";

import AdminRedisTtlIssueItem, {
    type AdminRedisTtlIssueData,
} from "../../../../components/admin/monitoring/redis/AdminRedisTtlIssueItem";

import AdminRedisPubSubItem, {
    type AdminRedisPubSubData,
} from "../../../../components/admin/monitoring/redis/AdminRedisPubSubItem";

import AdminRedisSlowCommandItem, {
    type AdminRedisSlowCommandData,
} from "../../../../components/admin/monitoring/redis/AdminRedisSlowCommandItem";

import AdminRedisAlertItem, {
    type AdminRedisAlertData,
} from "../../../../components/admin/monitoring/redis/AdminRedisAlertItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const NAMESPACES: AdminRedisNamespaceData[] = [
    {
        id:
            "tracking",

        name:
            "tracking:*",

        description:
            "Vị trí và trạng thái tracking realtime.",

        keyCount:
            4820,

        memory:
            "148 MB",

        avgTtl:
            "15 phút",

        expiredKeys:
            18420,

        evictedKeys:
            0,

        status:
            "NORMAL",
    },

    {
        id:
            "online-users",

        name:
            "online:*",

        description:
            "Trạng thái online của người dùng.",

        keyCount:
            1384,

        memory:
            "44 MB",

        avgTtl:
            "5 phút",

        expiredKeys:
            5280,

        evictedKeys:
            0,

        status:
            "NORMAL",
    },

    {
        id:
            "booking-runtime",

        name:
            "booking:*",

        description:
            "Runtime cache phục vụ các luồng Booking.",

        keyCount:
            2410,

        memory:
            "186 MB",

        avgTtl:
            "30 phút",

        expiredKeys:
            8640,

        evictedKeys:
            128,

        status:
            "WARNING",
    },

    {
        id:
            "provider-status",

        name:
            "provider:*",

        description:
            "Trạng thái hoạt động của Provider.",

        keyCount:
            840,

        memory:
            "62 MB",

        avgTtl:
            "10 phút",

        expiredKeys:
            3260,

        evictedKeys:
            0,

        status:
            "NORMAL",
    },
];

const TTL_ISSUES: AdminRedisTtlIssueData[] = [
    {
        id:
            "ttl-01",

        namespace:
            "booking:*",

        keyPattern:
            "booking:runtime:*",

        type:
            "NO_TTL",

        ttl:
            "Không có",

        affectedKeys:
            42,

        description:
            "Một số key thuộc vùng cache booking không có thời gian hết hạn.",
    },

    {
        id:
            "ttl-02",

        namespace:
            "tracking:*",

        keyPattern:
            "tracking:history:*",

        type:
            "TOO_LONG",

        ttl:
            "24 giờ",

        affectedKeys:
            118,

        description:
            "TTL cao hơn thời gian lưu cache thông thường của tracking.",
    },
];

const PUBSUB: AdminRedisPubSubData[] = [
    {
        id:
            "pubsub-tracking",

        channel:
            "ocean:tracking",

        description:
            "Cập nhật vị trí realtime.",

        subscribers:
            18,

        messageRate:
            "126 msg/s",

        messages24h:
            "4,8M",

        status:
            "ACTIVE",
    },

    {
        id:
            "pubsub-status",

        channel:
            "ocean:status",

        description:
            "Trạng thái online và runtime.",

        subscribers:
            9,

        messageRate:
            "42 msg/s",

        messages24h:
            "1,6M",

        status:
            "ACTIVE",
    },

    {
        id:
            "pubsub-notification",

        channel:
            "ocean:notification",

        description:
            "Realtime notification event.",

        subscribers:
            4,

        messageRate:
            "8 msg/s",

        messages24h:
            "286K",

        status:
            "ACTIVE",
    },
];

const SLOW_COMMANDS: AdminRedisSlowCommandData[] = [
    {
        id:
            "slow-01",

        command:
            "HGETALL",

        namespace:
            "booking:*",

        duration:
            "18,4 ms",

        threshold:
            "10 ms",

        occurredAt:
            "3 phút trước",

        count:
            12,

        severity:
            "WARNING",
    },

    {
        id:
            "slow-02",

        command:
            "ZRANGE",

        namespace:
            "tracking:*",

        duration:
            "34,6 ms",

        threshold:
            "10 ms",

        occurredAt:
            "8 phút trước",

        count:
            4,

        severity:
            "CRITICAL",
    },

    {
        id:
            "slow-03",

        command:
            "SMEMBERS",

        namespace:
            "online:*",

        duration:
            "14,2 ms",

        threshold:
            "10 ms",

        occurredAt:
            "16 phút trước",

        count:
            7,

        severity:
            "WARNING",
    },
];

const ALERTS: AdminRedisAlertData[] = [
    {
        id:
            "alert-memory",

        title:
            "Memory usage tăng",

        description:
            "Redis đang sử dụng phần lớn giới hạn memory được cấp.",

        metric:
            "used_memory",

        currentValue:
            "78%",

        threshold:
            "75%",

        severity:
            "WARNING",

        occurredAt:
            "2 phút trước",
    },

    {
        id:
            "alert-eviction",

        title:
            "Eviction tăng",

        description:
            "Namespace booking ghi nhận key bị eviction trong khoảng thời gian gần đây.",

        metric:
            "evicted_keys",

        currentValue:
            "128",

        threshold:
            "100 / giờ",

        severity:
            "WARNING",

        occurredAt:
            "5 phút trước",
    },

    {
        id:
            "alert-slow",

        title:
            "Slow command",

        description:
            "ZRANGE vượt ngưỡng latency cho phép.",

        metric:
            "slowlog",

        currentValue:
            "34,6 ms",

        threshold:
            "10 ms",

        severity:
            "CRITICAL",

        occurredAt:
            "8 phút trước",
    },
];

export default function AdminRedisDashboardScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Redis Dashboard"
                subtitle="Cache, memory, keyspace và realtime"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Intro */}
                <View className="mb-5">
                    <View className="flex-row items-center gap-2">
                        <Text className="text-xl font-semibold text-text">
                            Redis Performance
                        </Text>

                        <View className="rounded-md bg-emerald-50 px-2 py-1">
                            <Text className="text-[8px] font-medium text-success">
                                UP
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi memory, cache,
                        keyspace, TTL, Pub/Sub và
                        command latency của Redis.
                    </Text>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Trạng thái Redis hiện tại"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Memory used"
                                value="624 MB"
                                note="78% max memory"
                                valueClassName="text-amber-700"
                            />

                            <AdminRedisMetricCard
                                title="Max memory"
                                value="800 MB"
                                note="Configured limit"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Clients"
                                value="84"
                                note="Connected"
                            />

                            <AdminRedisMetricCard
                                title="Ops / sec"
                                value="8.240"
                                note="Current throughput"
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Cache */}
                <AdminSection
                    title="Cache Performance"
                    description="Hiệu quả sử dụng cache"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <View className="flex-row gap-4">
                            <RatioBlock
                                label="Hit ratio"
                                value="91,2%"
                                note="Tốt"
                                tone="SUCCESS"
                            />

                            <RatioBlock
                                label="Miss ratio"
                                value="8,8%"
                                note="Theo dõi"
                                tone="NORMAL"
                            />
                        </View>

                        <View className="mt-4 h-px bg-border" />

                        <View className="mt-4 flex-row gap-4">
                            <SimpleMetric
                                label="Commands processed"
                                value="48,2M"
                            />

                            <SimpleMetric
                                label="Evicted keys"
                                value="128"
                                warning
                            />

                            <SimpleMetric
                                label="Expired keys"
                                value="35.600"
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Memory */}
                <AdminSection
                    title="Memory"
                    description="Memory allocation và fragmentation"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <View className="flex-row items-end justify-between gap-3">
                            <View>
                                <Text className="text-[9px] text-text-secondary">
                                    Memory usage
                                </Text>

                                <Text className="mt-1 text-base font-semibold text-text">
                                    624 MB / 800 MB
                                </Text>
                            </View>

                            <Text className="text-xs font-medium text-amber-700">
                                78%
                            </Text>
                        </View>

                        <View className="mt-3 h-2 overflow-hidden rounded-full bg-sky">
                            <View
                                className="h-full rounded-full bg-amber-500"
                                style={{
                                    width:
                                        "78%",
                                }}
                            />
                        </View>

                        <View className="mt-4 flex-row gap-4">
                            <SimpleMetric
                                label="Peak"
                                value="712 MB"
                            />

                            <SimpleMetric
                                label="Fragmentation"
                                value="1.48"
                                warning
                            />

                            <SimpleMetric
                                label="RSS"
                                value="684 MB"
                            />
                        </View>

                        <Text className="mt-4 text-[9px] leading-4 text-text-secondary">
                            Fragmentation cao hơn mức
                            lý tưởng nhưng chưa ở ngưỡng
                            nghiêm trọng.
                        </Text>
                    </View>
                </AdminSection>

                {/* Namespace */}
                <AdminSection
                    title="Keyspace theo namespace"
                    description="Không hiển thị value của token hoặc session nhạy cảm"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {NAMESPACES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminRedisNamespaceItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        NAMESPACES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminRedisNamespaceDetail",
                                            {
                                                namespaceId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* TTL */}
                <AdminSection
                    title="TTL bất thường"
                    description="Key cache không có TTL hoặc TTL lệch chuẩn"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {TTL_ISSUES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminRedisTtlIssueItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        TTL_ISSUES.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* PubSub */}
                <AdminSection
                    title="Pub / Sub"
                    description="Channel và realtime message traffic"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {PUBSUB.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminRedisPubSubItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        PUBSUB.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminRedisPubSubDetail",
                                            {
                                                channelId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Slow Log */}
                <AdminSection
                    title="Slow Log"
                    description="Command có thời gian xử lý cao"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {SLOW_COMMANDS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminRedisSlowCommandItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        SLOW_COMMANDS.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminRedisSlowLogDetail",
                                            {
                                                slowLogId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Alerts */}
                <AdminSection
                    title="Cảnh báo Redis"
                    description="Metric đang vượt ngưỡng theo dõi"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {ALERTS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminRedisAlertItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        ALERTS.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Safety */}
                <AdminSection
                    title="Quyền thao tác"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Redis production được giới hạn thao tác
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Admin chỉ được xem thống kê
                            và xóa cache theo namespace
                            đã được hệ thống cho phép.
                            Không hỗ trợ FLUSHALL,
                            FLUSHDB hoặc xem giá trị
                            token/session.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function RatioBlock({
    label,
    value,
    note,
    tone,
}: {
    label: string;

    value: string;

    note: string;

    tone:
    | "SUCCESS"
    | "NORMAL";
}) {
    return (
        <View className="flex-1">
            <Text className="text-[9px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-1 text-xl font-semibold ${tone ===
                    "SUCCESS"
                    ? "text-success"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>

            <Text className="mt-1 text-[8px] text-text-secondary">
                {note}
            </Text>
        </View>
    );
}

function SimpleMetric({
    label,
    value,
    warning = false,
}: {
    label: string;

    value: string;

    warning?: boolean;
}) {
    return (
        <View className="flex-1">
            <Text className="text-[8px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-1 text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}
