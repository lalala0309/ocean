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

import AdminDatabaseMetricCard from "../../../../components/admin/monitoring/database/AdminDatabaseMetricCard";
import AdminDatabasePoolPanel from "../../../../components/admin/monitoring/database/AdminDatabasePoolPanel";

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
        "AdminDatabaseInstanceDetail"
    >;

type DatabaseStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

type PoolData = {
    active: number;
    idle: number;
    waiting: number;
    max: number;
    usagePercent: number;
};

type QueryPerformance = {
    avgLatency: string;
    p95: string;
    p99: string;
    qps: string;
    slowQueryCount: number;
};

type TransactionStats = {
    activeTransactions: number;
    longTransactions: number;
    lockWaits: number;
    deadlocks: number;
};

type StorageStats = {
    dataSize: string;
    indexSize: string;
    totalSize: string;
    freeSpace: string;
    growth24h: string;
    growth30d: string;
};

type TableSummary = {
    id: string;
    tableName: string;
    rows: string;
    totalSize: string;
    indexUsage: string;
    status:
    | "NORMAL"
    | "WARNING";
};

type SlowQuerySummary = {
    id: string;
    fingerprint: string;
    duration: string;
    executions: number;
    severity:
    | "WARNING"
    | "CRITICAL";
};

type DatabaseInstanceDetail = {
    id: string;

    name: string;
    serviceName: string;

    host: string;
    port: number;

    engine: string;
    version: string;
    environment: string;

    status:
    DatabaseStatus;

    connections: number;
    maxConnections: number;

    storage: string;

    pool:
    PoolData;

    query:
    QueryPerformance;

    transactions:
    TransactionStats;

    storageStats:
    StorageStats;

    topTables:
    TableSummary[];

    recentSlowQueries:
    SlowQuerySummary[];

    recommendation: string;

    relatedTraceId?: string;
};

const DATABASE_DETAILS: Record<
    string,
    DatabaseInstanceDetail
> = {
    "auth-db": {
        id:
            "auth-db",

        name:
            "auth_db",

        serviceName:
            "AUTH-SERVICE",

        host:
            "172.20.10.3",

        port:
            3306,

        engine:
            "MySQL",

        version:
            "8.0",

        environment:
            "PROD",

        status:
            "UP",

        connections:
            18,

        maxConnections:
            40,

        storage:
            "1,8 GB",

        pool: {
            active:
                18,

            idle:
                16,

            waiting:
                0,

            max:
                40,

            usagePercent:
                45,
        },

        query: {
            avgLatency:
                "12 ms",

            p95:
                "28 ms",

            p99:
                "46 ms",

            qps:
                "284/s",

            slowQueryCount:
                0,
        },

        transactions: {
            activeTransactions:
                6,

            longTransactions:
                0,

            lockWaits:
                0,

            deadlocks:
                0,
        },

        storageStats: {
            dataSize:
                "1,28 GB",

            indexSize:
                "542 MB",

            totalSize:
                "1,8 GB",

            freeSpace:
                "18,2 GB",

            growth24h:
                "+18 MB",

            growth30d:
                "+420 MB",
        },

        topTables: [
            {
                id:
                    "table-users",

                tableName:
                    "users",

                rows:
                    "184K",

                totalSize:
                    "542 MB",

                indexUsage:
                    "96%",

                status:
                    "NORMAL",
            },

            {
                id:
                    "table-auth-sessions",

                tableName:
                    "auth_sessions",

                rows:
                    "428K",

                totalSize:
                    "388 MB",

                indexUsage:
                    "94%",

                status:
                    "NORMAL",
            },
        ],

        recentSlowQueries:
            [],

        recommendation:
            "Database hoạt động ổn định. Tiếp tục theo dõi tăng trưởng bảng users và auth_sessions.",
    },

    "booking-db": {
        id:
            "booking-db",

        name:
            "booking_db",

        serviceName:
            "BOOKING-SERVICE",

        host:
            "172.20.10.4",

        port:
            3306,

        engine:
            "MySQL",

        version:
            "8.0",

        environment:
            "PROD",

        status:
            "UP",

        connections:
            24,

        maxConnections:
            40,

        storage:
            "4,6 GB",

        pool: {
            active:
                24,

            idle:
                12,

            waiting:
                1,

            max:
                40,

            usagePercent:
                60,
        },

        query: {
            avgLatency:
                "18 ms",

            p95:
                "64 ms",

            p99:
                "186 ms",

            qps:
                "216/s",

            slowQueryCount:
                1,
        },

        transactions: {
            activeTransactions:
                11,

            longTransactions:
                1,

            lockWaits:
                1,

            deadlocks:
                0,
        },

        storageStats: {
            dataSize:
                "3,7 GB",

            indexSize:
                "900 MB",

            totalSize:
                "4,6 GB",

            freeSpace:
                "15,4 GB",

            growth24h:
                "+42 MB",

            growth30d:
                "+860 MB",
        },

        topTables: [
            {
                id:
                    "table-bookings",

                tableName:
                    "bookings",

                rows:
                    "842K",

                totalSize:
                    "1,6 GB",

                indexUsage:
                    "92%",

                status:
                    "NORMAL",
            },

            {
                id:
                    "table-booking-history",

                tableName:
                    "booking_history",

                rows:
                    "2,8M",

                totalSize:
                    "1,2 GB",

                indexUsage:
                    "88%",

                status:
                    "NORMAL",
            },
        ],

        recentSlowQueries: [
            {
                id:
                    "slow-query-02",

                fingerprint:
                    "SELECT * FROM bookings WHERE provider_id = ? AND status = ?",

                duration:
                    "186 ms",

                executions:
                    124,

                severity:
                    "WARNING",
            },
        ],

        recommendation:
            "Theo dõi transaction kéo dài và query lọc provider_id/status. Hiện chưa cần hành động khẩn cấp.",
    },

    "payment-db": {
        id:
            "payment-db",

        name:
            "payment_db",

        serviceName:
            "PAYMENT-SERVICE",

        host:
            "172.20.10.4",

        port:
            3306,

        engine:
            "MySQL",

        version:
            "8.0",

        environment:
            "PROD",

        status:
            "DEGRADED",

        connections:
            35,

        maxConnections:
            40,

        storage:
            "3,2 GB",

        pool: {
            active:
                35,

            idle:
                3,

            waiting:
                4,

            max:
                40,

            usagePercent:
                88,
        },

        query: {
            avgLatency:
                "84 ms",

            p95:
                "210 ms",

            p99:
                "428 ms",

            qps:
                "148/s",

            slowQueryCount:
                48,
        },

        transactions: {
            activeTransactions:
                22,

            longTransactions:
                2,

            lockWaits:
                4,

            deadlocks:
                1,
        },

        storageStats: {
            dataSize:
                "2,5 GB",

            indexSize:
                "700 MB",

            totalSize:
                "3,2 GB",

            freeSpace:
                "16,8 GB",

            growth24h:
                "+76 MB",

            growth30d:
                "+1,1 GB",
        },

        topTables: [
            {
                id:
                    "table-payments",

                tableName:
                    "payments",

                rows:
                    "1,24M",

                totalSize:
                    "2,0 GB",

                indexUsage:
                    "64%",

                status:
                    "WARNING",
            },

            {
                id:
                    "table-payment-transactions",

                tableName:
                    "payment_transactions",

                rows:
                    "1,86M",

                totalSize:
                    "840 MB",

                indexUsage:
                    "78%",

                status:
                    "WARNING",
            },

            {
                id:
                    "table-refunds",

                tableName:
                    "refunds",

                rows:
                    "184K",

                totalSize:
                    "360 MB",

                indexUsage:
                    "91%",

                status:
                    "NORMAL",
            },
        ],

        recentSlowQueries: [
            {
                id:
                    "slow-query-01",

                fingerprint:
                    "SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC",

                duration:
                    "428 ms",

                executions:
                    48,

                severity:
                    "CRITICAL",
            },

            {
                id:
                    "slow-query-payment-02",

                fingerprint:
                    "SELECT * FROM payment_transactions WHERE status = ?",

                duration:
                    "246 ms",

                executions:
                    36,

                severity:
                    "WARNING",
            },
        ],

        recommendation:
            "Connection pool đang ở mức 88%, đồng thời slow query và lock wait tăng. Nên ưu tiên kiểm tra index của bảng payments, transaction kéo dài và giới hạn connection pool.",

        relatedTraceId:
            "10fe332cd8",
    },

    "provider-db": {
        id:
            "provider-db",

        name:
            "provider_db",

        serviceName:
            "PROVIDER-SERVICE",

        host:
            "172.20.10.5",

        port:
            3306,

        engine:
            "MySQL",

        version:
            "8.0",

        environment:
            "PROD",

        status:
            "UP",

        connections:
            17,

        maxConnections:
            40,

        storage:
            "2,7 GB",

        pool: {
            active:
                17,

            idle:
                18,

            waiting:
                0,

            max:
                40,

            usagePercent:
                43,
        },

        query: {
            avgLatency:
                "14 ms",

            p95:
                "38 ms",

            p99:
                "66 ms",

            qps:
                "124/s",

            slowQueryCount:
                0,
        },

        transactions: {
            activeTransactions:
                7,

            longTransactions:
                0,

            lockWaits:
                0,

            deadlocks:
                0,
        },

        storageStats: {
            dataSize:
                "2,1 GB",

            indexSize:
                "600 MB",

            totalSize:
                "2,7 GB",

            freeSpace:
                "17,3 GB",

            growth24h:
                "+22 MB",

            growth30d:
                "+510 MB",
        },

        topTables: [
            {
                id:
                    "table-provider-profiles",

                tableName:
                    "provider_profiles",

                rows:
                    "84K",

                totalSize:
                    "480 MB",

                indexUsage:
                    "94%",

                status:
                    "NORMAL",
            },

            {
                id:
                    "table-provider-addresses",

                tableName:
                    "provider_addresses",

                rows:
                    "128K",

                totalSize:
                    "340 MB",

                indexUsage:
                    "91%",

                status:
                    "NORMAL",
            },
        ],

        recentSlowQueries:
            [],

        recommendation:
            "Database hoạt động ổn định. Không phát hiện bất thường đáng chú ý.",
    },
};

export default function AdminDatabaseInstanceDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        databaseId,
    } = route.params;

    const database =
        DATABASE_DETAILS[
        databaseId
        ];

    if (!database) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Database Instance"
                    subtitle={
                        databaseId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy database.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const statusConfig =
        getStatusConfig(
            database.status,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Database Instance"
                subtitle={
                    database.name
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {
                                    database.name
                                }
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {
                                    database.serviceName
                                }
                                {" · "}
                                {
                                    database.environment
                                }
                            </Text>

                            <Text className="mt-3 text-xs text-[#587C8D]">
                                {
                                    database.host
                                }
                                :
                                {
                                    database.port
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
                                    database.status
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                <AdminSection
                    title="Tổng quan"
                    description="Chỉ số vận hành của database"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Connections"
                                value={`${database.connections}/${database.maxConnections}`}
                                note="Current / Max"
                                valueClassName={
                                    database.connections /
                                        database.maxConnections >=
                                        0.8
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />

                            <AdminDatabaseMetricCard
                                title="Queries / sec"
                                value={
                                    database.query.qps
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Avg latency"
                                value={
                                    database.query.avgLatency
                                }
                                valueClassName={
                                    database.status ===
                                        "DEGRADED"
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />

                            <AdminDatabaseMetricCard
                                title="Storage"
                                value={
                                    database.storage
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Thông tin instance"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Engine"
                            value={
                                database.engine
                            }
                        />

                        <InfoRow
                            label="Version"
                            value={
                                database.version
                            }
                        />

                        <InfoRow
                            label="Host"
                            value={
                                database.host
                            }
                        />

                        <InfoRow
                            label="Port"
                            value={String(
                                database.port,
                            )}
                        />

                        <InfoRow
                            label="Service"
                            value={
                                database.serviceName
                            }
                        />

                        <InfoRow
                            label="Environment"
                            value={
                                database.environment
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Connection Pool"
                    description="Mức sử dụng pool hiện tại"
                >
                    <AdminDatabasePoolPanel
                        data={
                            database.pool
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Query Performance"
                    description="Latency và slow query"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Average"
                            value={
                                database.query.avgLatency
                            }
                        />

                        <InfoRow
                            label="p95"
                            value={
                                database.query.p95
                            }
                        />

                        <InfoRow
                            label="p99"
                            value={
                                database.query.p99
                            }
                            warning={
                                database.status ===
                                "DEGRADED"
                            }
                        />

                        <InfoRow
                            label="Queries / sec"
                            value={
                                database.query.qps
                            }
                        />

                        <InfoRow
                            label="Slow queries"
                            value={String(
                                database.query
                                    .slowQueryCount,
                            )}
                            warning={
                                database.query
                                    .slowQueryCount >
                                0
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Transactions & Locks"
                    description="Transaction và contention"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Active transactions"
                            value={String(
                                database.transactions
                                    .activeTransactions,
                            )}
                        />

                        <InfoRow
                            label="Long transactions"
                            value={String(
                                database.transactions
                                    .longTransactions,
                            )}
                            warning={
                                database.transactions
                                    .longTransactions >
                                0
                            }
                        />

                        <InfoRow
                            label="Lock waits"
                            value={String(
                                database.transactions
                                    .lockWaits,
                            )}
                            warning={
                                database.transactions
                                    .lockWaits >
                                0
                            }
                        />

                        <InfoRow
                            label="Deadlocks"
                            value={String(
                                database.transactions
                                    .deadlocks,
                            )}
                            warning={
                                database.transactions
                                    .deadlocks >
                                0
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Storage"
                    description="Dung lượng và tăng trưởng dữ liệu"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Data size"
                            value={
                                database.storageStats
                                    .dataSize
                            }
                        />

                        <InfoRow
                            label="Index size"
                            value={
                                database.storageStats
                                    .indexSize
                            }
                        />

                        <InfoRow
                            label="Total size"
                            value={
                                database.storageStats
                                    .totalSize
                            }
                        />

                        <InfoRow
                            label="Free space"
                            value={
                                database.storageStats
                                    .freeSpace
                            }
                        />

                        <InfoRow
                            label="Growth 24h"
                            value={
                                database.storageStats
                                    .growth24h
                            }
                        />

                        <InfoRow
                            label="Growth 30d"
                            value={
                                database.storageStats
                                    .growth30d
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Top Tables"
                    description="Bảng chiếm nhiều dữ liệu hoặc cần theo dõi index"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {database.topTables.map(
                            (
                                table,
                                index,
                            ) => (
                                <TableRow
                                    key={
                                        table.id
                                    }
                                    table={
                                        table
                                    }
                                    showDivider={
                                        index !==
                                        database
                                            .topTables
                                            .length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminDatabaseTableDetail",
                                            {
                                                tableId:
                                                    table.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Slow Queries gần đây"
                    description="Query chậm thuộc database này"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {database.recentSlowQueries.length >
                            0 ? (
                            database.recentSlowQueries.map(
                                (
                                    query,
                                    index,
                                ) => (
                                    <SlowQueryRow
                                        key={
                                            query.id
                                        }
                                        query={
                                            query
                                        }
                                        showDivider={
                                            index !==
                                            database
                                                .recentSlowQueries
                                                .length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminDatabaseSlowQueryDetail",
                                                {
                                                    queryId:
                                                        query.id,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-6">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không có slow query đáng chú ý.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Khuyến nghị"
                    description="Đề xuất dựa trên trạng thái hiện tại"
                >
                    <View
                        className={`rounded-lg border p-4 ${database.status ===
                            "DEGRADED"
                            ? "border-amber-200 bg-amber-50"
                            : "border-border bg-white"
                            }`}
                    >
                        <Text
                            className={`text-xs leading-5 ${database.status ===
                                "DEGRADED"
                                ? "text-amber-800"
                                : "text-text-secondary"
                                }`}
                        >
                            {
                                database.recommendation
                            }
                        </Text>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Giám sát liên quan"
                    description="Mở dữ liệu service và trace liên quan"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ActionRow
                            icon={
                                Server
                            }
                            title="Service Health"
                            description={
                                database.serviceName
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            database.serviceName,
                                    },
                                );
                            }}
                        />

                        {database.relatedTraceId && (
                            <ActionRow
                                icon={
                                    Radar
                                }
                                title="Distributed Trace"
                                description={
                                    database.relatedTraceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                database.relatedTraceId!,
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
                            description={`Log của ${database.serviceName}`}
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            database.serviceName,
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

function TableRow({
    table,
    showDivider,
    onPress,
}: {
    table:
    TableSummary;

    showDivider: boolean;

    onPress: () => void;
}) {
    const warning =
        table.status ===
        "WARNING";

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <Text className="text-xs font-medium text-text">
                        {
                            table.tableName
                        }
                    </Text>

                    <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Text className="text-[8px] text-text-secondary">
                            ROWS{" "}
                            <Text className="font-medium text-text">
                                {
                                    table.rows
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            SIZE{" "}
                            <Text className="font-medium text-text">
                                {
                                    table.totalSize
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            INDEX{" "}
                            <Text
                                className={`font-medium ${warning
                                    ? "text-amber-700"
                                    : "text-text"
                                    }`}
                            >
                                {
                                    table.indexUsage
                                }
                            </Text>
                        </Text>
                    </View>
                </View>

                <ArrowUpRight
                    size={15}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function SlowQueryRow({
    query,
    showDivider,
    onPress,
}: {
    query:
    SlowQuerySummary;

    showDivider: boolean;

    onPress: () => void;
}) {
    const critical =
        query.severity ===
        "CRITICAL";

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <Text
                        numberOfLines={2}
                        className="text-xs font-medium text-text"
                    >
                        {
                            query.fingerprint
                        }
                    </Text>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {query.executions} executions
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
                            query.duration
                        }
                    </Text>
                </View>

                <ArrowUpRight
                    size={15}
                    color="#64748B"
                />
            </View>
        </Pressable>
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
        DatabaseStatus,
) {
    if (
        status ===
        "UP"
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
