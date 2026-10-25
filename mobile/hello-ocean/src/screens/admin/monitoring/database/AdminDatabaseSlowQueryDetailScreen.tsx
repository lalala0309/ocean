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

import AdminDatabaseMetricCard from "../../../../components/admin/monitoring/database/AdminDatabaseMetricCard";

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
        "AdminDatabaseSlowQueryDetail"
    >;

type QuerySeverity =
    | "WARNING"
    | "CRITICAL";

type QueryHistoryPoint = {
    id: string;

    time: string;

    duration: string;

    rowsExamined: string;

    rowsReturned: string;

    status:
    | "NORMAL"
    | "WARNING"
    | "CRITICAL";
};

type QueryIndexInfo = {
    table: string;

    indexName: string;

    used: boolean;

    selectivity: string;

    note: string;

    tableId?: string;
};

type DatabaseSlowQueryDetail = {
    id: string;

    databaseId: string;

    database: string;

    serviceName: string;

    fingerprint: string;

    severity:
    QuerySeverity;

    currentDuration: string;

    avgDuration: string;

    p95: string;

    p99: string;

    threshold: string;

    executionCount: number;

    rowsExamined: string;

    rowsReturned: string;

    scanRatio: string;

    resultRatio: string;

    tempTables: number;

    filesort: boolean;

    fullTableScan: boolean;

    occurredAt: string;

    lastSeenAt: string;

    relatedTraceId?: string;

    history:
    QueryHistoryPoint[];

    indexes:
    QueryIndexInfo[];

    possibleCauses:
    string[];

    recommendations:
    string[];
};

const SLOW_QUERY_DETAILS: Record<
    string,
    DatabaseSlowQueryDetail
> = {
    "slow-query-01": {
        id:
            "slow-query-01",

        databaseId:
            "payment-db",

        database:
            "payment_db",

        serviceName:
            "PAYMENT-SERVICE",

        fingerprint:
            "SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC",

        severity:
            "CRITICAL",

        currentDuration:
            "428 ms",

        avgDuration:
            "214 ms",

        p95:
            "348 ms",

        p99:
            "428 ms",

        threshold:
            "200 ms",

        executionCount:
            48,

        rowsExamined:
            "12.480",

        rowsReturned:
            "48",

        scanRatio:
            "260 : 1",

        resultRatio:
            "0,38%",

        tempTables:
            3,

        filesort:
            true,

        fullTableScan:
            false,

        occurredAt:
            "3 phút trước",

        lastSeenAt:
            "Vừa cập nhật",

        relatedTraceId:
            "10fe332cd8",

        history: [
            {
                id:
                    "payment-history-01",

                time:
                    "08:00",

                duration:
                    "148 ms",

                rowsExamined:
                    "6.420",

                rowsReturned:
                    "44",

                status:
                    "NORMAL",
            },

            {
                id:
                    "payment-history-02",

                time:
                    "08:05",

                duration:
                    "226 ms",

                rowsExamined:
                    "8.760",

                rowsReturned:
                    "46",

                status:
                    "WARNING",
            },

            {
                id:
                    "payment-history-03",

                time:
                    "08:10",

                duration:
                    "312 ms",

                rowsExamined:
                    "10.840",

                rowsReturned:
                    "48",

                status:
                    "WARNING",
            },

            {
                id:
                    "payment-history-04",

                time:
                    "Hiện tại",

                duration:
                    "428 ms",

                rowsExamined:
                    "12.480",

                rowsReturned:
                    "48",

                status:
                    "CRITICAL",
            },
        ],

        indexes: [
            {
                table:
                    "payments",

                indexName:
                    "idx_payments_booking_id",

                used:
                    true,

                selectivity:
                    "68%",

                note:
                    "Index booking_id được sử dụng nhưng chưa tối ưu cho ORDER BY created_at.",

                tableId:
                    "table-payments",
            },

            {
                table:
                    "payments",

                indexName:
                    "idx_payments_created_at",

                used:
                    false,

                selectivity:
                    "42%",

                note:
                    "Query vẫn cần filesort vì chưa có composite index phù hợp.",

                tableId:
                    "table-payments",
            },
        ],

        possibleCauses: [
            "Query trả SELECT * nên đọc nhiều column hơn mức cần thiết.",
            "ORDER BY created_at DESC gây filesort trên tập row lớn.",
            "Index booking_id chưa bao phủ đồng thời booking_id và created_at.",
            "Số row examined cao hơn nhiều so với rows returned.",
        ],

        recommendations: [
            "Xem xét composite index trên booking_id và created_at nếu phù hợp với workload thực tế.",
            "Chỉ SELECT các column thực sự cần thay vì SELECT *.",
            "Giới hạn số bản ghi trả về bằng pagination hoặc LIMIT nếu nghiệp vụ cho phép.",
            "Đối chiếu Distributed Trace để xác định mức ảnh hưởng của query lên request PAYMENT-SERVICE.",
        ],
    },

    "slow-query-02": {
        id:
            "slow-query-02",

        databaseId:
            "booking-db",

        database:
            "booking_db",

        serviceName:
            "BOOKING-SERVICE",

        fingerprint:
            "SELECT * FROM bookings WHERE provider_id = ? AND status = ?",

        severity:
            "WARNING",

        currentDuration:
            "186 ms",

        avgDuration:
            "124 ms",

        p95:
            "164 ms",

        p99:
            "186 ms",

        threshold:
            "150 ms",

        executionCount:
            124,

        rowsExamined:
            "8.640",

        rowsReturned:
            "214",

        scanRatio:
            "40 : 1",

        resultRatio:
            "2,48%",

        tempTables:
            0,

        filesort:
            false,

        fullTableScan:
            false,

        occurredAt:
            "9 phút trước",

        lastSeenAt:
            "2 phút trước",

        history: [
            {
                id:
                    "booking-history-01",

                time:
                    "08:00",

                duration:
                    "92 ms",

                rowsExamined:
                    "4.860",

                rowsReturned:
                    "184",

                status:
                    "NORMAL",
            },

            {
                id:
                    "booking-history-02",

                time:
                    "08:05",

                duration:
                    "118 ms",

                rowsExamined:
                    "6.120",

                rowsReturned:
                    "198",

                status:
                    "NORMAL",
            },

            {
                id:
                    "booking-history-03",

                time:
                    "08:10",

                duration:
                    "162 ms",

                rowsExamined:
                    "7.980",

                rowsReturned:
                    "206",

                status:
                    "WARNING",
            },

            {
                id:
                    "booking-history-04",

                time:
                    "Hiện tại",

                duration:
                    "186 ms",

                rowsExamined:
                    "8.640",

                rowsReturned:
                    "214",

                status:
                    "WARNING",
            },
        ],

        indexes: [
            {
                table:
                    "bookings",

                indexName:
                    "idx_bookings_provider_id",

                used:
                    true,

                selectivity:
                    "71%",

                note:
                    "Index provider_id được sử dụng nhưng query còn filter thêm status.",

                tableId:
                    "table-bookings",
            },

            {
                table:
                    "bookings",

                indexName:
                    "idx_bookings_status",

                used:
                    false,

                selectivity:
                    "36%",

                note:
                    "Có thể cân nhắc composite index nếu query này xuất hiện thường xuyên.",

                tableId:
                    "table-bookings",
            },
        ],

        possibleCauses: [
            "Số lần execution cao làm tổng chi phí query đáng kể.",
            "Filter kết hợp provider_id và status chưa được tối ưu bằng một index phù hợp.",
            "Rows examined tăng theo số booking của provider.",
        ],

        recommendations: [
            "Kiểm tra execution plan thực tế của query.",
            "Cân nhắc composite index provider_id + status nếu phù hợp.",
            "Áp dụng pagination cho danh sách Booking.",
            "Theo dõi lại latency sau khi dữ liệu booking tăng thêm.",
        ],
    },
};

export default function AdminDatabaseSlowQueryDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        queryId,
    } = route.params;

    const query =
        SLOW_QUERY_DETAILS[
        queryId
        ];

    if (!query) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Slow Query"
                    subtitle={queryId}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy slow query.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const critical =
        query.severity ===
        "CRITICAL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Slow Query"
                subtitle={`${query.database} · ${query.serviceName}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                SQL fingerprint
                            </Text>

                            <Text
                                selectable
                                className="mt-2 text-[11px] leading-5 text-text"
                            >
                                {query.fingerprint}
                            </Text>

                            <Text className="mt-3 text-[9px] text-text-secondary">
                                {query.database}
                                {" · "}
                                {query.serviceName}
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
                                {query.severity}
                            </Text>
                        </View>
                    </View>
                </View>

                <AdminSection
                    title="Tổng quan"
                    description="Latency và tần suất thực thi"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Duration"
                                value={query.currentDuration}
                                note="Hiện tại"
                                valueClassName={
                                    critical
                                        ? "text-danger"
                                        : "text-amber-700"
                                }
                            />

                            <AdminDatabaseMetricCard
                                title="Executions"
                                value={String(
                                    query.executionCount,
                                )}
                                note="Recent window"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Rows examined"
                                value={query.rowsExamined}
                            />

                            <AdminDatabaseMetricCard
                                title="Rows returned"
                                value={query.rowsReturned}
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Latency"
                    description="Các percentile của query"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Average"
                            value={query.avgDuration}
                        />

                        <InfoRow
                            label="p95"
                            value={query.p95}
                        />

                        <InfoRow
                            label="p99"
                            value={query.p99}
                            warning={critical}
                        />

                        <InfoRow
                            label="Threshold"
                            value={query.threshold}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Execution Analysis"
                    description="Mức độ quét dữ liệu của query"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Rows examined"
                            value={query.rowsExamined}
                        />

                        <InfoRow
                            label="Rows returned"
                            value={query.rowsReturned}
                        />

                        <InfoRow
                            label="Scan ratio"
                            value={query.scanRatio}
                            warning
                        />

                        <InfoRow
                            label="Result ratio"
                            value={query.resultRatio}
                        />

                        <InfoRow
                            label="Temporary table"
                            value={String(
                                query.tempTables,
                            )}
                            warning={
                                query.tempTables > 0
                            }
                        />

                        <InfoRow
                            label="Filesort"
                            value={
                                query.filesort
                                    ? "Có"
                                    : "Không"
                            }
                            warning={query.filesort}
                        />

                        <InfoRow
                            label="Full table scan"
                            value={
                                query.fullTableScan
                                    ? "Có"
                                    : "Không"
                            }
                            warning={
                                query.fullTableScan
                            }
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Latency History"
                    description="Biến động query gần đây"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {query.history.map(
                            (
                                item,
                                index,
                            ) => (
                                <HistoryRow
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        query.history.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Index Analysis"
                    description="Index liên quan đến query"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {query.indexes.map(
                            (
                                item,
                                index,
                            ) => (
                                <IndexRow
                                    key={`${item.table}-${item.indexName}`}
                                    item={item}
                                    showDivider={
                                        index !==
                                        query.indexes.length -
                                        1
                                    }
                                    onPress={() => {
                                        if (
                                            !item.tableId
                                        ) {
                                            return;
                                        }

                                        navigation.navigate(
                                            "AdminDatabaseTableDetail",
                                            {
                                                tableId:
                                                    item.tableId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Nguyên nhân có thể"
                    description="Các dấu hiệu cần kiểm tra thêm"
                >
                    <TextList
                        items={
                            query.possibleCauses
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Khuyến nghị"
                    description="Hướng tối ưu query"
                >
                    <TextList
                        items={
                            query.recommendations
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Thông tin ghi nhận"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Phát hiện"
                            value={query.occurredAt}
                        />

                        <InfoRow
                            label="Last seen"
                            value={query.lastSeenAt}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Giám sát liên quan"
                    description="Đối chiếu với database, service và trace"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <ActionRow
                            icon={Database}
                            title="Database Instance"
                            description={query.database}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminDatabaseInstanceDetail",
                                    {
                                        databaseId:
                                            query.databaseId,
                                    },
                                );
                            }}
                        />

                        <ActionRow
                            icon={Server}
                            title="Service Health"
                            description={query.serviceName}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceHealth",
                                    {
                                        serviceName:
                                            query.serviceName,
                                    },
                                );
                            }}
                        />

                        {query.relatedTraceId && (
                            <ActionRow
                                icon={Radar}
                                title="Distributed Trace"
                                description={
                                    query.relatedTraceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                query.relatedTraceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <ActionRow
                            icon={FileText}
                            title="Application Logs"
                            description={`Log của ${query.serviceName}`}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            query.serviceName,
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

function HistoryRow({
    item,
    showDivider,
}: {
    item:
    QueryHistoryPoint;

    showDivider: boolean;
}) {
    const config =
        getHistoryStatusConfig(
            item.status,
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

            <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                <Text className="text-[8px] text-text-secondary">
                    SCAN{" "}
                    <Text className="font-medium text-text">
                        {item.rowsExamined}
                    </Text>
                </Text>

                <Text className="text-[8px] text-text-secondary">
                    RETURN{" "}
                    <Text className="font-medium text-text">
                        {item.rowsReturned}
                    </Text>
                </Text>
            </View>
        </View>
    );
}

function IndexRow({
    item,
    showDivider,
    onPress,
}: {
    item:
    QueryIndexInfo;

    showDivider: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={!item.tableId}
            className={`px-4 py-4 ${item.tableId
                ? "active:bg-cream"
                : ""
                } ${showDivider
                    ? "border-b border-border"
                    : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.indexName}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.table}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${item.used
                                ? "bg-emerald-50"
                                : "bg-amber-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${item.used
                                    ? "text-success"
                                    : "text-amber-700"
                                    }`}
                            >
                                {item.used
                                    ? "USED"
                                    : "NOT USED"}
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                        {item.note}
                    </Text>

                    <Text className="mt-2 text-[8px] text-text-secondary">
                        SELECTIVITY{" "}
                        <Text className="font-medium text-text">
                            {item.selectivity}
                        </Text>
                    </Text>
                </View>

                {item.tableId && (
                    <ArrowUpRight
                        size={15}
                        color="#64748B"
                    />
                )}
            </View>
        </Pressable>
    );
}

function TextList({
    items,
}: {
    items: string[];
}) {
    return (
        <View className="overflow-hidden rounded-lg border border-border bg-white px-4">
            {items.map(
                (
                    item,
                    index,
                ) => (
                    <View
                        key={`${index}-${item}`}
                        className={`flex-row gap-3 py-3.5 ${index !==
                            items.length - 1
                            ? "border-b border-border"
                            : ""
                            }`}
                    >
                        <Text className="text-[10px] text-text-secondary">
                            {index + 1}.
                        </Text>

                        <Text className="flex-1 text-[10px] leading-4 text-text">
                            {item}
                        </Text>
                    </View>
                ),
            )}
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

function getHistoryStatusConfig(
    status:
        QueryHistoryPoint["status"],
) {
    if (
        status ===
        "CRITICAL"
    ) {
        return {
            text:
                "text-danger",
        };
    }

    if (
        status ===
        "WARNING"
    ) {
        return {
            text:
                "text-amber-700",
        };
    }

    return {
        text:
            "text-success",
    };
}
