import type { RouteProp } from "@react-navigation/native";
import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    Trash2,
} from "lucide-react-native";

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
        "AdminRedisNamespaceDetail"
    >;

type NamespaceStatus =
    | "NORMAL"
    | "WARNING";

type TtlDistribution = {
    label: string;
    count: number;
    percent: number;
};

type KeyPattern = {
    id: string;
    pattern: string;
    keyCount: number;
    memory: string;
    avgTtl: string;
    status:
    | "NORMAL"
    | "WARNING";
};

type NamespaceDetail = {
    id: string;

    name: string;

    description: string;

    status:
    NamespaceStatus;

    keyCount: number;

    memory: string;

    memoryPercent: number;

    avgTtl: string;

    expiredKeys: number;

    evictedKeys: number;

    hits: string;

    misses: string;

    hitRatio: string;

    noTtlKeys: number;

    longestTtl: string;

    shortestTtl: string;

    canClear: boolean;

    protectedReason?: string;

    ttlDistribution:
    TtlDistribution[];

    keyPatterns:
    KeyPattern[];
};

const NAMESPACE_DETAILS: Record<
    string,
    NamespaceDetail
> = {
    tracking: {
        id:
            "tracking",

        name:
            "tracking:*",

        description:
            "Cache phục vụ vị trí và trạng thái tracking realtime.",

        status:
            "NORMAL",

        keyCount:
            4820,

        memory:
            "148 MB",

        memoryPercent:
            24,

        avgTtl:
            "15 phút",

        expiredKeys:
            18420,

        evictedKeys:
            0,

        hits:
            "8,4M",

        misses:
            "420K",

        hitRatio:
            "95,2%",

        noTtlKeys:
            0,

        longestTtl:
            "24 giờ",

        shortestTtl:
            "2 phút",

        canClear:
            true,

        ttlDistribution: [
            {
                label:
                    "< 5 phút",

                count:
                    420,

                percent:
                    9,
            },
            {
                label:
                    "5 - 15 phút",

                count:
                    3460,

                percent:
                    72,
            },
            {
                label:
                    "15 - 60 phút",

                count:
                    822,

                percent:
                    17,
            },
            {
                label:
                    "> 60 phút",

                count:
                    118,

                percent:
                    2,
            },
        ],

        keyPatterns: [
            {
                id:
                    "tracking-live",

                pattern:
                    "tracking:live:*",

                keyCount:
                    2860,

                memory:
                    "82 MB",

                avgTtl:
                    "10 phút",

                status:
                    "NORMAL",
            },
            {
                id:
                    "tracking-provider",

                pattern:
                    "tracking:provider:*",

                keyCount:
                    1842,

                memory:
                    "54 MB",

                avgTtl:
                    "15 phút",

                status:
                    "NORMAL",
            },
            {
                id:
                    "tracking-history",

                pattern:
                    "tracking:history:*",

                keyCount:
                    118,

                memory:
                    "12 MB",

                avgTtl:
                    "24 giờ",

                status:
                    "WARNING",
            },
        ],
    },

    "online-users": {
        id:
            "online-users",

        name:
            "online:*",

        description:
            "Trạng thái online của người dùng trong Ocean.",

        status:
            "NORMAL",

        keyCount:
            1384,

        memory:
            "44 MB",

        memoryPercent:
            7,

        avgTtl:
            "5 phút",

        expiredKeys:
            5280,

        evictedKeys:
            0,

        hits:
            "4,2M",

        misses:
            "184K",

        hitRatio:
            "95,8%",

        noTtlKeys:
            0,

        longestTtl:
            "10 phút",

        shortestTtl:
            "1 phút",

        canClear:
            true,

        ttlDistribution: [
            {
                label:
                    "< 5 phút",

                count:
                    620,

                percent:
                    45,
            },
            {
                label:
                    "5 - 15 phút",

                count:
                    764,

                percent:
                    55,
            },
        ],

        keyPatterns: [
            {
                id:
                    "online-user",

                pattern:
                    "online:user:*",

                keyCount:
                    1052,

                memory:
                    "32 MB",

                avgTtl:
                    "5 phút",

                status:
                    "NORMAL",
            },
            {
                id:
                    "online-provider",

                pattern:
                    "online:provider:*",

                keyCount:
                    332,

                memory:
                    "12 MB",

                avgTtl:
                    "5 phút",

                status:
                    "NORMAL",
            },
        ],
    },

    "booking-runtime": {
        id:
            "booking-runtime",

        name:
            "booking:*",

        description:
            "Runtime cache hỗ trợ các luồng Booking.",

        status:
            "WARNING",

        keyCount:
            2410,

        memory:
            "186 MB",

        memoryPercent:
            30,

        avgTtl:
            "30 phút",

        expiredKeys:
            8640,

        evictedKeys:
            128,

        hits:
            "12,8M",

        misses:
            "1,7M",

        hitRatio:
            "88,3%",

        noTtlKeys:
            42,

        longestTtl:
            "6 giờ",

        shortestTtl:
            "4 phút",

        canClear:
            true,

        ttlDistribution: [
            {
                label:
                    "Không TTL",

                count:
                    42,

                percent:
                    2,
            },
            {
                label:
                    "< 15 phút",

                count:
                    518,

                percent:
                    21,
            },
            {
                label:
                    "15 - 60 phút",

                count:
                    1720,

                percent:
                    71,
            },
            {
                label:
                    "> 60 phút",

                count:
                    130,

                percent:
                    6,
            },
        ],

        keyPatterns: [
            {
                id:
                    "booking-runtime-key",

                pattern:
                    "booking:runtime:*",

                keyCount:
                    1240,

                memory:
                    "108 MB",

                avgTtl:
                    "30 phút",

                status:
                    "WARNING",
            },
            {
                id:
                    "booking-access",

                pattern:
                    "booking:access:*",

                keyCount:
                    820,

                memory:
                    "48 MB",

                avgTtl:
                    "15 phút",

                status:
                    "NORMAL",
            },
            {
                id:
                    "booking-state",

                pattern:
                    "booking:state:*",

                keyCount:
                    350,

                memory:
                    "30 MB",

                avgTtl:
                    "1 giờ",

                status:
                    "NORMAL",
            },
        ],
    },

    "provider-status": {
        id:
            "provider-status",

        name:
            "provider:*",

        description:
            "Cache trạng thái hoạt động của Provider.",

        status:
            "NORMAL",

        keyCount:
            840,

        memory:
            "62 MB",

        memoryPercent:
            10,

        avgTtl:
            "10 phút",

        expiredKeys:
            3260,

        evictedKeys:
            0,

        hits:
            "3,1M",

        misses:
            "210K",

        hitRatio:
            "93,7%",

        noTtlKeys:
            0,

        longestTtl:
            "30 phút",

        shortestTtl:
            "2 phút",

        canClear:
            true,

        ttlDistribution: [
            {
                label:
                    "< 5 phút",

                count:
                    180,

                percent:
                    21,
            },
            {
                label:
                    "5 - 15 phút",

                count:
                    590,

                percent:
                    70,
            },
            {
                label:
                    "> 15 phút",

                count:
                    70,

                percent:
                    9,
            },
        ],

        keyPatterns: [
            {
                id:
                    "provider-online",

                pattern:
                    "provider:online:*",

                keyCount:
                    460,

                memory:
                    "28 MB",

                avgTtl:
                    "5 phút",

                status:
                    "NORMAL",
            },
            {
                id:
                    "provider-runtime",

                pattern:
                    "provider:runtime:*",

                keyCount:
                    380,

                memory:
                    "34 MB",

                avgTtl:
                    "15 phút",

                status:
                    "NORMAL",
            },
        ],
    },
};

export default function AdminRedisNamespaceDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        namespaceId,
    } = route.params;

    const namespace =
        NAMESPACE_DETAILS[
        namespaceId
        ];

    if (!namespace) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Redis Namespace"
                    subtitle={
                        namespaceId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy namespace.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const warning =
        namespace.status ===
        "WARNING";

    const handleClearNamespace =
        () => {
            if (
                !namespace.canClear
            ) {
                return;
            }

            Alert.alert(
                "Xóa cache namespace",
                `Bạn có chắc muốn xóa cache thuộc ${namespace.name}?\n\nThao tác chỉ áp dụng cho namespace này, không xóa toàn bộ Redis.`,
                [
                    {
                        text:
                            "Hủy",

                        style:
                            "cancel",
                    },
                    {
                        text:
                            "Xóa cache",

                        style:
                            "destructive",

                        onPress:
                            () => {
                                // TODO:
                                // Gọi API backend:
                                // DELETE /api/admin/redis/namespaces/{namespaceId}/cache

                                console.log(
                                    "CLEAR REDIS NAMESPACE:",
                                    namespace.id,
                                );
                            },
                    },
                ],
            );
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Redis Namespace"
                subtitle={
                    namespace.name
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Header */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {
                                    namespace.name
                                }
                            </Text>

                            <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                                {
                                    namespace.description
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${warning
                                ? "bg-amber-50"
                                : "bg-emerald-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${warning
                                    ? "text-amber-700"
                                    : "text-success"
                                    }`}
                            >
                                {
                                    namespace.status
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Thống kê hiện tại của namespace"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Keys"
                                value={namespace.keyCount.toLocaleString()}
                                note="Current keys"
                            />

                            <AdminRedisMetricCard
                                title="Memory"
                                value={
                                    namespace.memory
                                }
                                note={`${namespace.memoryPercent}% Redis memory`}
                                valueClassName={
                                    namespace.memoryPercent >=
                                        30
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminRedisMetricCard
                                title="Hit ratio"
                                value={
                                    namespace.hitRatio
                                }
                                note="Cache efficiency"
                                valueClassName={
                                    parseFloat(
                                        namespace.hitRatio.replace(
                                            ",",
                                            ".",
                                        ),
                                    ) <
                                        90
                                        ? "text-amber-700"
                                        : "text-success"
                                }
                            />

                            <AdminRedisMetricCard
                                title="Avg TTL"
                                value={
                                    namespace.avgTtl
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Cache */}
                <AdminSection
                    title="Cache Performance"
                    description="Hit, miss và vòng đời key"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Cache hits"
                            value={
                                namespace.hits
                            }
                        />

                        <InfoRow
                            label="Cache misses"
                            value={
                                namespace.misses
                            }
                        />

                        <InfoRow
                            label="Expired keys"
                            value={namespace.expiredKeys.toLocaleString()}
                        />

                        <InfoRow
                            label="Evicted keys"
                            value={namespace.evictedKeys.toLocaleString()}
                            warning={
                                namespace.evictedKeys >
                                0
                            }
                        />

                        <InfoRow
                            label="Keys không TTL"
                            value={namespace.noTtlKeys.toLocaleString()}
                            warning={
                                namespace.noTtlKeys >
                                0
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* TTL */}
                <AdminSection
                    title="TTL Analysis"
                    description="Phân bố thời gian tồn tại của key"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <View className="flex-row gap-4">
                            <SmallMetric
                                label="Shortest"
                                value={
                                    namespace.shortestTtl
                                }
                            />

                            <SmallMetric
                                label="Average"
                                value={
                                    namespace.avgTtl
                                }
                            />

                            <SmallMetric
                                label="Longest"
                                value={
                                    namespace.longestTtl
                                }
                            />
                        </View>

                        <View className="mt-4 h-px bg-border" />

                        <View className="mt-4 gap-4">
                            {namespace.ttlDistribution.map(
                                (
                                    item,
                                ) => (
                                    <TtlRow
                                        key={
                                            item.label
                                        }
                                        item={
                                            item
                                        }
                                    />
                                ),
                            )}
                        </View>
                    </View>
                </AdminSection>

                {/* Patterns */}
                <AdminSection
                    title="Key Patterns"
                    description="Chỉ hiển thị pattern và thống kê, không hiển thị value"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {namespace.keyPatterns.map(
                            (
                                item,
                                index,
                            ) => (
                                <KeyPatternRow
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        namespace
                                            .keyPatterns
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Safety */}
                <AdminSection
                    title="Quản lý cache"
                    description="Thao tác được giới hạn theo namespace"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Xóa cache {
                                namespace.name
                            }
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Chỉ các key thuộc
                            namespace này được xóa.
                            Không ảnh hưởng đến các
                            namespace Redis khác.
                        </Text>

                        <View className="mt-3 rounded-md bg-amber-50 px-3 py-2.5">
                            <Text className="text-[9px] leading-4 text-amber-800">
                                Không hỗ trợ FLUSHALL,
                                FLUSHDB hoặc xem giá trị
                                token/session trên giao
                                diện Admin.
                            </Text>
                        </View>

                        {namespace.canClear ? (
                            <Pressable
                                onPress={
                                    handleClearNamespace
                                }
                                className="mt-4 flex-row items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-3 active:bg-red-100"
                            >
                                <Trash2
                                    size={
                                        15
                                    }
                                    color="#DC2626"
                                />

                                <Text className="text-xs font-medium text-danger">
                                    Xóa cache namespace
                                </Text>
                            </Pressable>
                        ) : (
                            <View className="mt-4 rounded-lg bg-slate-100 px-4 py-3">
                                <Text className="text-center text-xs text-text-secondary">
                                    Namespace được bảo vệ
                                </Text>
                            </View>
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
            className={`flex-row items-center justify-between gap-4 px-4 py-3.5 ${showDivider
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
                className={`text-xs font-medium ${warning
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

function SmallMetric({
    label,
    value,
}: {
    label: string;

    value: string;
}) {
    return (
        <View className="flex-1">
            <Text className="text-[8px] uppercase tracking-wide text-text-secondary">
                {
                    label
                }
            </Text>

            <Text className="mt-1 text-xs font-medium text-text">
                {
                    value
                }
            </Text>
        </View>
    );
}

function TtlRow({
    item,
}: {
    item:
    TtlDistribution;
}) {
    const warning =
        item.label ===
        "Không TTL";

    return (
        <View>
            <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[10px] text-text-secondary">
                    {
                        item.label
                    }
                </Text>

                <Text
                    className={`text-[10px] font-medium ${warning
                        ? "text-amber-700"
                        : "text-text"
                        }`}
                >
                    {
                        item.count.toLocaleString()
                    }
                    {" · "}
                    {
                        item.percent
                    }
                    %
                </Text>
            </View>

            <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky">
                <View
                    className={`h-full rounded-full ${warning
                        ? "bg-amber-500"
                        : "bg-[#587C8D]"
                        }`}
                    style={{
                        width: `${Math.min(
                            item.percent,
                            100,
                        )}%`,
                    }}
                />
            </View>
        </View>
    );
}

function KeyPatternRow({
    item,
    showDivider,
}: {
    item:
    KeyPattern;

    showDivider: boolean;
}) {
    const warning =
        item.status ===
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
                    <Text
                        selectable
                        className="text-xs font-medium text-text"
                    >
                        {
                            item.pattern
                        }
                    </Text>

                    <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Text className="text-[8px] text-text-secondary">
                            KEY{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.keyCount.toLocaleString()
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            MEMORY{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.memory
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            TTL{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.avgTtl
                                }
                            </Text>
                        </Text>
                    </View>
                </View>

                <View
                    className={`rounded-md px-2 py-1 ${warning
                        ? "bg-amber-50"
                        : "bg-emerald-50"
                        }`}
                >
                    <Text
                        className={`text-[8px] font-medium ${warning
                            ? "text-amber-700"
                            : "text-success"
                            }`}
                    >
                        {
                            item.status
                        }
                    </Text>
                </View>
            </View>
        </View>
    );
}
