import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    ArrowUpRight,
    Database,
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

import AdminDatabaseMetricCard from "../../../../components/admin/monitoring/database/AdminDatabaseMetricCard";

import AdminDatabaseSlowQueryItem, {
    type AdminDatabaseSlowQueryData,
} from "../../../../components/admin/monitoring/database/AdminDatabaseSlowQueryItem";

import AdminDatabaseAlertItem, {
    type AdminDatabaseAlertData,
} from "../../../../components/admin/monitoring/database/AdminDatabaseAlertItem";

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
        "AdminDatabaseTableDetail"
    >;

type TableStatus =
    | "NORMAL"
    | "WARNING"
    | "CRITICAL";

type IndexStatus =
    | "USED"
    | "LOW_USAGE"
    | "UNUSED";

type IndexItem = {
    id: string;

    name: string;

    columns: string[];

    type: string;

    cardinality: string;

    size: string;

    usagePercent: number;

    status:
    IndexStatus;

    scans: string;

    note: string;
};

type StoragePoint = {
    id: string;

    period: string;

    dataSize: string;

    indexSize: string;

    totalSize: string;

    growth: string;
};

type IoStats = {
    readsPerSecond: string;

    writesPerSecond: string;

    rowsRead: string;

    rowsChanged: string;

    fullTableScans: number;

    indexScans: string;
};

type DatabaseTableDetail = {
    id: string;

    databaseId: string;

    database: string;

    serviceName: string;

    tableName: string;

    engine: string;

    status:
    TableStatus;

    rows: string;

    dataSize: string;

    indexSize: string;

    totalSize: string;

    indexUsage: string;

    averageRowSize: string;

    autoIncrement?: string;

    lastAnalyzeAt: string;

    lastOptimizeAt?: string;

    io:
    IoStats;

    indexes:
    IndexItem[];

    storageHistory:
    StoragePoint[];

    slowQueries:
    AdminDatabaseSlowQueryData[];

    alerts:
    AdminDatabaseAlertData[];

    recommendations:
    string[];
};

const TABLE_DETAILS: Record<
    string,
    DatabaseTableDetail
> = {
    "table-payments": {
        id:
            "table-payments",

        databaseId:
            "payment-db",

        database:
            "payment_db",

        serviceName:
            "PAYMENT-SERVICE",

        tableName:
            "payments",

        engine:
            "InnoDB",

        status:
            "WARNING",

        rows:
            "1,24M",

        dataSize:
            "1,6 GB",

        indexSize:
            "420 MB",

        totalSize:
            "2,0 GB",

        indexUsage:
            "64%",

        averageRowSize:
            "1,38 KB",

        autoIncrement:
            "1.284.294",

        lastAnalyzeAt:
            "2 giờ trước",

        lastOptimizeAt:
            "18 ngày trước",

        io: {
            readsPerSecond:
                "1.840/s",

            writesPerSecond:
                "148/s",

            rowsRead:
                "24,8M",

            rowsChanged:
                "182K",

            fullTableScans:
                38,

            indexScans:
                "14,2M",
        },

        indexes: [
            {
                id:
                    "idx-payments-primary",

                name:
                    "PRIMARY",

                columns: [
                    "payment_id",
                ],

                type:
                    "BTREE",

                cardinality:
                    "1,24M",

                size:
                    "124 MB",

                usagePercent:
                    100,

                status:
                    "USED",

                scans:
                    "8,4M",

                note:
                    "Primary key được sử dụng ổn định.",
            },

            {
                id:
                    "idx-payments-booking",

                name:
                    "idx_payments_booking_id",

                columns: [
                    "booking_id",
                ],

                type:
                    "BTREE",

                cardinality:
                    "842K",

                size:
                    "86 MB",

                usagePercent:
                    68,

                status:
                    "USED",

                scans:
                    "3,8M",

                note:
                    "Được sử dụng thường xuyên nhưng chưa tối ưu cho ORDER BY created_at.",
            },

            {
                id:
                    "idx-payments-created",

                name:
                    "idx_payments_created_at",

                columns: [
                    "created_at",
                ],

                type:
                    "BTREE",

                cardinality:
                    "1,18M",

                size:
                    "92 MB",

                usagePercent:
                    18,

                status:
                    "LOW_USAGE",

                scans:
                    "124K",

                note:
                    "Usage thấp. Query booking_id + created_at vẫn xuất hiện filesort.",
            },

            {
                id:
                    "idx-payments-status",

                name:
                    "idx_payments_status",

                columns: [
                    "status",
                ],

                type:
                    "BTREE",

                cardinality:
                    "8",

                size:
                    "42 MB",

                usagePercent:
                    4,

                status:
                    "LOW_USAGE",

                scans:
                    "18K",

                note:
                    "Selectivity thấp do số trạng thái nhỏ.",
            },
        ],

        storageHistory: [
            {
                id:
                    "payment-size-24h",

                period:
                    "24 giờ trước",

                dataSize:
                    "1,54 GB",

                indexSize:
                    "408 MB",

                totalSize:
                    "1,94 GB",

                growth:
                    "+3,1%",
            },

            {
                id:
                    "payment-size-7d",

                period:
                    "7 ngày trước",

                dataSize:
                    "1,42 GB",

                indexSize:
                    "384 MB",

                totalSize:
                    "1,80 GB",

                growth:
                    "+11,1%",
            },

            {
                id:
                    "payment-size-30d",

                period:
                    "30 ngày trước",

                dataSize:
                    "1,08 GB",

                indexSize:
                    "318 MB",

                totalSize:
                    "1,39 GB",

                growth:
                    "+43,9%",
            },
        ],

        slowQueries: [
            {
                id:
                    "slow-query-01",

                database:
                    "payment_db",

                fingerprint:
                    "SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC",

                serviceName:
                    "PAYMENT-SERVICE",

                duration:
                    "428 ms",

                executions:
                    48,

                rowsExamined:
                    "12.480",

                rowsReturned:
                    "48",

                occurredAt:
                    "3 phút trước",

                severity:
                    "CRITICAL",
            },
        ],

        alerts: [
            {
                id:
                    "table-payment-index-alert",

                title:
                    "Index usage thấp",

                database:
                    "payment_db",

                description:
                    "Một số index trên bảng payments có tỷ lệ sử dụng thấp trong khi slow query vẫn xuất hiện.",

                currentValue:
                    "64%",

                threshold:
                    "80%",

                severity:
                    "WARNING",

                occurredAt:
                    "4 phút trước",
            },

            {
                id:
                    "table-payment-growth-alert",

                title:
                    "Dung lượng tăng nhanh",

                database:
                    "payment_db",

                description:
                    "Tổng dung lượng bảng payments tăng gần 44% trong 30 ngày.",

                currentValue:
                    "+43,9%",

                threshold:
                    "30% / tháng",

                severity:
                    "WARNING",

                occurredAt:
                    "12 phút trước",
            },
        ],

        recommendations: [
            "Kiểm tra execution plan của query theo booking_id và created_at.",
            "Cân nhắc composite index (booking_id, created_at) nếu phù hợp với workload thực tế.",
            "Đánh giá lại idx_payments_status do selectivity thấp.",
            "Hạn chế SELECT * ở các query thường xuyên.",
            "Theo dõi tốc độ tăng storage của payments để lên kế hoạch archive dữ liệu cũ.",
        ],
    },

    "table-bookings": {
        id:
            "table-bookings",

        databaseId:
            "booking-db",

        database:
            "booking_db",

        serviceName:
            "BOOKING-SERVICE",

        tableName:
            "bookings",

        engine:
            "InnoDB",

        status:
            "NORMAL",

        rows:
            "842K",

        dataSize:
            "1,3 GB",

        indexSize:
            "286 MB",

        totalSize:
            "1,6 GB",

        indexUsage:
            "92%",

        averageRowSize:
            "1,62 KB",

        autoIncrement:
            "862.148",

        lastAnalyzeAt:
            "4 giờ trước",

        lastOptimizeAt:
            "12 ngày trước",

        io: {
            readsPerSecond:
                "1.120/s",

            writesPerSecond:
                "84/s",

            rowsRead:
                "18,4M",

            rowsChanged:
                "96K",

            fullTableScans:
                4,

            indexScans:
                "15,8M",
        },

        indexes: [
            {
                id:
                    "idx-bookings-primary",

                name:
                    "PRIMARY",

                columns: [
                    "booking_id",
                ],

                type:
                    "BTREE",

                cardinality:
                    "842K",

                size:
                    "88 MB",

                usagePercent:
                    100,

                status:
                    "USED",

                scans:
                    "7,8M",

                note:
                    "Primary index hoạt động bình thường.",
            },

            {
                id:
                    "idx-bookings-provider",

                name:
                    "idx_bookings_provider_id",

                columns: [
                    "provider_id",
                ],

                type:
                    "BTREE",

                cardinality:
                    "48K",

                size:
                    "64 MB",

                usagePercent:
                    94,

                status:
                    "USED",

                scans:
                    "4,2M",

                note:
                    "Được sử dụng thường xuyên cho danh sách Booking của Provider.",
            },

            {
                id:
                    "idx-bookings-status",

                name:
                    "idx_bookings_status",

                columns: [
                    "status",
                ],

                type:
                    "BTREE",

                cardinality:
                    "12",

                size:
                    "38 MB",

                usagePercent:
                    72,

                status:
                    "USED",

                scans:
                    "2,4M",

                note:
                    "Hoạt động ổn định nhưng có thể xem xét composite index cho provider_id + status.",
            },
        ],

        storageHistory: [
            {
                id:
                    "booking-size-24h",

                period:
                    "24 giờ trước",

                dataSize:
                    "1,28 GB",

                indexSize:
                    "282 MB",

                totalSize:
                    "1,56 GB",

                growth:
                    "+1,9%",
            },

            {
                id:
                    "booking-size-7d",

                period:
                    "7 ngày trước",

                dataSize:
                    "1,22 GB",

                indexSize:
                    "268 MB",

                totalSize:
                    "1,49 GB",

                growth:
                    "+7,4%",
            },

            {
                id:
                    "booking-size-30d",

                period:
                    "30 ngày trước",

                dataSize:
                    "1,08 GB",

                indexSize:
                    "242 MB",

                totalSize:
                    "1,32 GB",

                growth:
                    "+21,2%",
            },
        ],

        slowQueries: [
            {
                id:
                    "slow-query-02",

                database:
                    "booking_db",

                fingerprint:
                    "SELECT * FROM bookings WHERE provider_id = ? AND status = ?",

                serviceName:
                    "BOOKING-SERVICE",

                duration:
                    "186 ms",

                executions:
                    124,

                rowsExamined:
                    "8.640",

                rowsReturned:
                    "214",

                occurredAt:
                    "9 phút trước",

                severity:
                    "WARNING",
            },
        ],

        alerts:
            [],

        recommendations: [
            "Table hiện hoạt động ổn định.",
            "Theo dõi query kết hợp provider_id và status.",
            "Có thể cân nhắc composite index nếu query này tiếp tục tăng tần suất.",
        ],
    },

    "table-users": {
        id:
            "table-users",

        databaseId:
            "auth-db",

        database:
            "auth_db",

        serviceName:
            "AUTH-SERVICE",

        tableName:
            "users",

        engine:
            "InnoDB",

        status:
            "NORMAL",

        rows:
            "184K",

        dataSize:
            "420 MB",

        indexSize:
            "122 MB",

        totalSize:
            "542 MB",

        indexUsage:
            "96%",

        averageRowSize:
            "2,34 KB",

        autoIncrement:
            "188.640",

        lastAnalyzeAt:
            "6 giờ trước",

        lastOptimizeAt:
            "21 ngày trước",

        io: {
            readsPerSecond:
                "680/s",

            writesPerSecond:
                "18/s",

            rowsRead:
                "8,2M",

            rowsChanged:
                "12K",

            fullTableScans:
                1,

            indexScans:
                "7,9M",
        },

        indexes: [
            {
                id:
                    "idx-users-primary",

                name:
                    "PRIMARY",

                columns: [
                    "user_id",
                ],

                type:
                    "BTREE",

                cardinality:
                    "184K",

                size:
                    "42 MB",

                usagePercent:
                    100,

                status:
                    "USED",

                scans:
                    "4,8M",

                note:
                    "Primary key hoạt động bình thường.",
            },

            {
                id:
                    "idx-users-email",

                name:
                    "uk_users_email",

                columns: [
                    "email",
                ],

                type:
                    "BTREE",

                cardinality:
                    "184K",

                size:
                    "48 MB",

                usagePercent:
                    98,

                status:
                    "USED",

                scans:
                    "2,6M",

                note:
                    "Index email có selectivity và usage cao.",
            },
        ],

        storageHistory: [
            {
                id:
                    "users-size-24h",

                period:
                    "24 giờ trước",

                dataSize:
                    "418 MB",

                indexSize:
                    "121 MB",

                totalSize:
                    "539 MB",

                growth:
                    "+0,6%",
            },

            {
                id:
                    "users-size-30d",

                period:
                    "30 ngày trước",

                dataSize:
                    "392 MB",

                indexSize:
                    "116 MB",

                totalSize:
                    "508 MB",

                growth:
                    "+6,7%",
            },
        ],

        slowQueries:
            [],

        alerts:
            [],

        recommendations: [
            "Index usage tốt.",
            "Không phát hiện full table scan đáng chú ý.",
            "Tiếp tục theo dõi tốc độ tăng dữ liệu người dùng.",
        ],
    },
};

export default function AdminDatabaseTableDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        tableId,
    } = route.params;

    const table =
        TABLE_DETAILS[
        tableId
        ];

    if (!table) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Table & Index"
                    subtitle={tableId}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy table.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const statusConfig =
        getTableStatusConfig(
            table.status,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Table & Index"
                subtitle={`${table.database}.${table.tableName}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* =========================
                    HEADER
                ========================= */}

                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {table.tableName}
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {table.database}
                                {" · "}
                                {table.serviceName}
                            </Text>

                            <Text className="mt-3 text-[10px] text-[#587C8D]">
                                {table.engine}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${statusConfig.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${statusConfig.text}`}
                            >
                                {table.status}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* =========================
                    OVERVIEW
                ========================= */}

                <AdminSection
                    title="Tổng quan"
                    description="Dung lượng và dữ liệu của table"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Rows"
                                value={table.rows}
                                note="Estimated rows"
                            />

                            <AdminDatabaseMetricCard
                                title="Total size"
                                value={table.totalSize}
                                note="Data + index"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Data size"
                                value={table.dataSize}
                            />

                            <AdminDatabaseMetricCard
                                title="Index usage"
                                value={table.indexUsage}
                                valueClassName={
                                    table.status ===
                                        "WARNING"
                                        ? "text-amber-700"
                                        : "text-success"
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* =========================
                    TABLE INFO
                ========================= */}

                <AdminSection
                    title="Thông tin table"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Database"
                            value={table.database}
                        />

                        <InfoRow
                            label="Table"
                            value={table.tableName}
                        />

                        <InfoRow
                            label="Engine"
                            value={table.engine}
                        />

                        <InfoRow
                            label="Rows"
                            value={table.rows}
                        />

                        <InfoRow
                            label="Average row size"
                            value={
                                table.averageRowSize
                            }
                        />

                        {table.autoIncrement && (
                            <InfoRow
                                label="Auto increment"
                                value={
                                    table.autoIncrement
                                }
                            />
                        )}

                        <InfoRow
                            label="Last ANALYZE"
                            value={
                                table.lastAnalyzeAt
                            }
                        />

                        <InfoRow
                            label="Last OPTIMIZE"
                            value={
                                table.lastOptimizeAt ??
                                "Chưa ghi nhận"
                            }
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* =========================
                    IO
                ========================= */}

                <AdminSection
                    title="Table I/O"
                    description="Hoạt động đọc và ghi"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Reads / sec"
                                value={
                                    table.io
                                        .readsPerSecond
                                }
                            />

                            <AdminDatabaseMetricCard
                                title="Writes / sec"
                                value={
                                    table.io
                                        .writesPerSecond
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Full scans"
                                value={String(
                                    table.io
                                        .fullTableScans,
                                )}
                                note="Recent window"
                                valueClassName={
                                    table.io
                                        .fullTableScans >
                                        20
                                        ? "text-amber-700"
                                        : "text-text"
                                }
                            />

                            <AdminDatabaseMetricCard
                                title="Index scans"
                                value={
                                    table.io
                                        .indexScans
                                }
                            />
                        </View>
                    </View>

                    <View className="mt-2 overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Rows read"
                            value={
                                table.io.rowsRead
                            }
                        />

                        <InfoRow
                            label="Rows changed"
                            value={
                                table.io.rowsChanged
                            }
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* =========================
                    INDEX
                ========================= */}

                <AdminSection
                    title="Index Analysis"
                    description={`${table.indexes.length} index đang được theo dõi`}
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {table.indexes.map(
                            (
                                index,
                                position,
                            ) => (
                                <IndexRow
                                    key={index.id}
                                    item={index}
                                    showDivider={
                                        position !==
                                        table.indexes
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* =========================
                    STORAGE
                ========================= */}

                <AdminSection
                    title="Storage Growth"
                    description="Biến động dung lượng table"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {table.storageHistory.map(
                            (
                                item,
                                index,
                            ) => (
                                <StorageRow
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        table
                                            .storageHistory
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* =========================
                    SLOW QUERY
                    TÁI SỬ DỤNG COMPONENT CŨ
                ========================= */}

                <AdminSection
                    title="Slow Queries liên quan"
                    description="Query chậm sử dụng table này"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {table.slowQueries.length >
                            0 ? (
                            table.slowQueries.map(
                                (
                                    query,
                                    index,
                                ) => (
                                    <AdminDatabaseSlowQueryItem
                                        key={
                                            query.id
                                        }
                                        item={
                                            query
                                        }
                                        showDivider={
                                            index !==
                                            table
                                                .slowQueries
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
                            <EmptyState text="Không có slow query đáng chú ý liên quan đến table này." />
                        )}
                    </View>
                </AdminSection>

                {/* =========================
                    ALERTS
                    TÁI SỬ DỤNG COMPONENT CŨ
                ========================= */}

                {table.alerts.length >
                    0 && (
                        <AdminSection
                            title="Cảnh báo"
                            description="Cảnh báo liên quan trực tiếp đến table"
                        >
                            <View className="overflow-hidden rounded-lg border border-border bg-white">
                                {table.alerts.map(
                                    (
                                        alert,
                                        index,
                                    ) => (
                                        <AdminDatabaseAlertItem
                                            key={
                                                alert.id
                                            }
                                            item={
                                                alert
                                            }
                                            showDivider={
                                                index !==
                                                table
                                                    .alerts
                                                    .length -
                                                1
                                            }
                                        />
                                    ),
                                )}
                            </View>
                        </AdminSection>
                    )}

                {/* =========================
                    RECOMMENDATIONS
                ========================= */}

                <AdminSection
                    title="Khuyến nghị"
                    description="Hướng kiểm tra và tối ưu"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white px-4">
                        {table.recommendations.map(
                            (
                                recommendation,
                                index,
                            ) => (
                                <View
                                    key={`${table.id}-recommendation-${index}`}
                                    className={`flex-row gap-3 py-3.5 ${index !==
                                        table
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

                {/* =========================
                    SAFETY
                ========================= */}

                <AdminSection
                    title="Giới hạn thao tác"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Table Monitoring chỉ đọc
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Giao diện chỉ hiển thị
                            metadata, thống kê I/O,
                            index và query fingerprint.
                            Không cho phép chạy ALTER,
                            DROP, DELETE hoặc tạo index
                            trực tiếp từ màn hình Admin.
                        </Text>
                    </View>
                </AdminSection>

                {/* =========================
                    RELATED
                ========================= */}

                <AdminSection
                    title="Giám sát liên quan"
                    description="Mở database và service liên quan"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ActionRow
                            icon={Database}
                            title="Database Instance"
                            description={
                                table.database
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminDatabaseInstanceDetail",
                                    {
                                        databaseId:
                                            table.databaseId,
                                    },
                                );
                            }}
                        />

                        <ActionRow
                            icon={Server}
                            title="Service Health"
                            description={
                                table.serviceName
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            table.serviceName,
                                    },
                                );
                            }}
                        />

                        <ActionRow
                            icon={FileText}
                            title="Application Logs"
                            description={`Log của ${table.serviceName}`}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            table.serviceName,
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
                className={`max-w-[64%] text-right text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function IndexRow({
    item,
    showDivider,
}: {
    item:
    IndexItem;

    showDivider: boolean;
}) {
    const config =
        getIndexStatusConfig(
            item.status,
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
                        {item.name}
                    </Text>

                    <Text className="mt-1 text-[9px] text-text-secondary">
                        {item.columns.join(
                            ", ",
                        )}
                    </Text>
                </View>

                <View
                    className={`rounded-md px-2 py-1 ${config.container}`}
                >
                    <Text
                        className={`text-[8px] font-medium ${config.text}`}
                    >
                        {config.label}
                    </Text>
                </View>
            </View>

            <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                <SmallMetric
                    label="TYPE"
                    value={item.type}
                />

                <SmallMetric
                    label="CARDINALITY"
                    value={
                        item.cardinality
                    }
                />

                <SmallMetric
                    label="SIZE"
                    value={item.size}
                />

                <SmallMetric
                    label="SCANS"
                    value={item.scans}
                />
            </View>

            <View className="mt-3">
                <View className="mb-1.5 flex-row items-center justify-between">
                    <Text className="text-[8px] text-text-secondary">
                        Index usage
                    </Text>

                    <Text
                        className={`text-[9px] font-medium ${config.text}`}
                    >
                        {item.usagePercent}%
                    </Text>
                </View>

                <View className="h-1.5 overflow-hidden rounded-full bg-sky">
                    <View
                        className={`h-full rounded-full ${config.bar}`}
                        style={{
                            width: `${Math.min(
                                item.usagePercent,
                                100,
                            )}%`,
                        }}
                    />
                </View>
            </View>

            <Text className="mt-3 text-[9px] leading-4 text-text-secondary">
                {item.note}
            </Text>
        </View>
    );
}

function StorageRow({
    item,
    showDivider,
}: {
    item:
    StoragePoint;

    showDivider: boolean;
}) {
    const highGrowth =
        parseFloat(
            item.growth
                .replace("+", "")
                .replace(",", ".")
                .replace("%", ""),
        ) >= 30;

    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[10px] font-medium text-text">
                    {item.period}
                </Text>

                <Text
                    className={`text-[10px] font-medium ${highGrowth
                        ? "text-amber-700"
                        : "text-[#587C8D]"
                        }`}
                >
                    {item.growth}
                </Text>
            </View>

            <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                <SmallMetric
                    label="DATA"
                    value={
                        item.dataSize
                    }
                />

                <SmallMetric
                    label="INDEX"
                    value={
                        item.indexSize
                    }
                />

                <SmallMetric
                    label="TOTAL"
                    value={
                        item.totalSize
                    }
                />
            </View>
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
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text className="font-medium text-text">
                {value}
            </Text>
        </Text>
    );
}

function EmptyState({
    text,
}: {
    text: string;
}) {
    return (
        <View className="px-4 py-6">
            <Text className="text-center text-xs text-text-secondary">
                {text}
            </Text>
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
            onPress={onPress}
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

function getTableStatusConfig(
    status:
        TableStatus,
) {
    if (
        status ===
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
        status ===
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
            "bg-emerald-50",

        text:
            "text-success",
    };
}

function getIndexStatusConfig(
    status:
        IndexStatus,
) {
    if (
        status ===
        "USED"
    ) {
        return {
            label:
                "USED",

            container:
                "bg-emerald-50",

            text:
                "text-success",

            bar:
                "bg-[#587C8D]",
        };
    }

    if (
        status ===
        "LOW_USAGE"
    ) {
        return {
            label:
                "LOW USE",

            container:
                "bg-amber-50",

            text:
                "text-amber-700",

            bar:
                "bg-amber-500",
        };
    }

    return {
        label:
            "UNUSED",

        container:
            "bg-red-50",

        text:
            "text-danger",

        bar:
            "bg-danger",
    };
}
