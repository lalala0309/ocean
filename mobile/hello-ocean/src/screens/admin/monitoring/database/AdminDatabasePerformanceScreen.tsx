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

import AdminDatabaseMetricCard from "../../../../components/admin/monitoring/database/AdminDatabaseMetricCard";

import AdminDatabaseInstanceItem, {
    type AdminDatabaseInstanceData,
} from "../../../../components/admin/monitoring/database/AdminDatabaseInstanceItem";

import AdminDatabasePoolPanel from "../../../../components/admin/monitoring/database/AdminDatabasePoolPanel";

import AdminDatabaseSlowQueryItem, {
    type AdminDatabaseSlowQueryData,
} from "../../../../components/admin/monitoring/database/AdminDatabaseSlowQueryItem";

import AdminDatabaseLockItem, {
    type AdminDatabaseLockData,
} from "../../../../components/admin/monitoring/database/AdminDatabaseLockItem";

import AdminDatabaseTableItem, {
    type AdminDatabaseTableData,
} from "../../../../components/admin/monitoring/database/AdminDatabaseTableItem";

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

const DATABASES: AdminDatabaseInstanceData[] = [
    {
        id: "auth-db",
        name: "auth_db",
        serviceName: "AUTH-SERVICE",
        host: "172.20.10.3",
        port: 3306,
        status: "UP",
        connections: 18,
        maxConnections: 40,
        qps: "284/s",
        avgLatency: "12 ms",
        storage: "1,8 GB",
    },
    {
        id: "booking-db",
        name: "booking_db",
        serviceName: "BOOKING-SERVICE",
        host: "172.20.10.4",
        port: 3306,
        status: "UP",
        connections: 24,
        maxConnections: 40,
        qps: "216/s",
        avgLatency: "18 ms",
        storage: "4,6 GB",
    },
    {
        id: "payment-db",
        name: "payment_db",
        serviceName: "PAYMENT-SERVICE",
        host: "172.20.10.4",
        port: 3306,
        status: "DEGRADED",
        connections: 35,
        maxConnections: 40,
        qps: "148/s",
        avgLatency: "84 ms",
        storage: "3,2 GB",
    },
    {
        id: "provider-db",
        name: "provider_db",
        serviceName: "PROVIDER-SERVICE",
        host: "172.20.10.5",
        port: 3306,
        status: "UP",
        connections: 17,
        maxConnections: 40,
        qps: "124/s",
        avgLatency: "14 ms",
        storage: "2,7 GB",
    },
];

const SLOW_QUERIES: AdminDatabaseSlowQueryData[] = [
    {
        id: "slow-query-01",
        database: "payment_db",
        fingerprint:
            "SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC",
        serviceName: "PAYMENT-SERVICE",
        duration: "428 ms",
        executions: 48,
        rowsExamined: "12.480",
        rowsReturned: "48",
        occurredAt: "3 phút trước",
        severity: "CRITICAL",
    },
    {
        id: "slow-query-02",
        database: "booking_db",
        fingerprint:
            "SELECT * FROM bookings WHERE provider_id = ? AND status = ?",
        serviceName: "BOOKING-SERVICE",
        duration: "186 ms",
        executions: 124,
        rowsExamined: "8.640",
        rowsReturned: "214",
        occurredAt: "9 phút trước",
        severity: "WARNING",
    },
];

const LOCKS: AdminDatabaseLockData[] = [
    {
        id: "lock-01",
        database: "payment_db",
        type: "LOCK_WAIT",
        duration: "2,8 s",
        transactionId: "trx-9842",
        waitingFor: "trx-9837",
        serviceName: "PAYMENT-SERVICE",
        severity: "WARNING",
        occurredAt: "4 phút trước",
    },
    {
        id: "lock-02",
        database: "booking_db",
        type: "LONG_TRANSACTION",
        duration: "8,4 s",
        transactionId: "trx-7621",
        serviceName: "BOOKING-SERVICE",
        severity: "WARNING",
        occurredAt: "12 phút trước",
    },
];

const TABLES: AdminDatabaseTableData[] = [
    {
        id: "table-payments",
        database: "payment_db",
        tableName: "payments",
        rows: "1,24M",
        dataSize: "1,6 GB",
        indexSize: "420 MB",
        totalSize: "2,0 GB",
        indexUsage: "64%",
        status: "WARNING",
    },
    {
        id: "table-bookings",
        database: "booking_db",
        tableName: "bookings",
        rows: "842K",
        dataSize: "1,3 GB",
        indexSize: "286 MB",
        totalSize: "1,6 GB",
        indexUsage: "92%",
        status: "NORMAL",
    },
    {
        id: "table-users",
        database: "auth_db",
        tableName: "users",
        rows: "184K",
        dataSize: "420 MB",
        indexSize: "122 MB",
        totalSize: "542 MB",
        indexUsage: "96%",
        status: "NORMAL",
    },
];

const ALERTS: AdminDatabaseAlertData[] = [
    {
        id: "db-alert-pool",
        title: "Connection pool gần đầy",
        database: "payment_db",
        description:
            "Số connection active đang tiến gần giới hạn pool.",
        currentValue: "35 / 40",
        threshold: "80%",
        severity: "WARNING",
        occurredAt: "2 phút trước",
    },
    {
        id: "db-alert-query",
        title: "Slow query tăng",
        database: "payment_db",
        description:
            "Số query vượt 200 ms tăng trong khoảng thời gian gần đây.",
        currentValue: "48",
        threshold: "30 / 15 phút",
        severity: "CRITICAL",
        occurredAt: "3 phút trước",
    },
];

export default function AdminDatabasePerformanceScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Database Performance"
                subtitle="Query, connection pool, lock và storage"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <Text className="text-xl font-semibold text-text">
                        MySQL Performance
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi hiệu năng database,
                        query latency, connection pool,
                        transaction và index của Ocean.
                    </Text>
                </View>

                <AdminSection
                    title="Tổng quan"
                    description="Hiệu năng database hiện tại"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Database"
                                value="4"
                                note="Đang theo dõi"
                            />

                            <AdminDatabaseMetricCard
                                title="Queries / sec"
                                value="772"
                                note="Tổng hệ thống"
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDatabaseMetricCard
                                title="Slow query"
                                value="2"
                                note="Đáng chú ý"
                                valueClassName="text-amber-700"
                            />

                            <AdminDatabaseMetricCard
                                title="Lock wait"
                                value="2"
                                note="Gần đây"
                                valueClassName="text-amber-700"
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Database Instances"
                    description="Database theo từng service"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {DATABASES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminDatabaseInstanceItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        DATABASES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminDatabaseInstanceDetail",
                                            {
                                                databaseId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Connection Pool"
                    description="Pool của PAYMENT-SERVICE đang được chú ý"
                >
                    <AdminDatabasePoolPanel
                        data={{
                            active: 35,
                            idle: 3,
                            waiting: 4,
                            max: 40,
                            usagePercent:
                                88,
                        }}
                    />
                </AdminSection>

                <AdminSection
                    title="Slow Queries"
                    description="Query có latency cao"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {SLOW_QUERIES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminDatabaseSlowQueryItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        SLOW_QUERIES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminDatabaseSlowQueryDetail",
                                            {
                                                queryId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Locks & Transactions"
                    description="Lock wait và transaction kéo dài"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {LOCKS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminDatabaseLockItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        LOCKS.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Tables & Index"
                    description="Dung lượng và hiệu quả sử dụng index"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {TABLES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminDatabaseTableItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        TABLES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminDatabaseTableDetail",
                                            {
                                                tableId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Cảnh báo Database"
                    description="Metrics đang vượt ngưỡng theo dõi"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {ALERTS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminDatabaseAlertItem
                                    key={item.id}
                                    item={item}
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

                <AdminSection
                    title="Giới hạn thao tác"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Database Monitoring chỉ đọc
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Admin chỉ xem thống kê,
                            query fingerprint và metadata
                            phục vụ giám sát. Không chạy
                            SQL tùy ý, không sửa hoặc xóa
                            dữ liệu trực tiếp từ màn này.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
