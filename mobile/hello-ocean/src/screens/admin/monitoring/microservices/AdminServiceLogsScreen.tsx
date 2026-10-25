import type { RouteProp } from "@react-navigation/native";
import {
    RefreshCw,
    Search,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminServiceLogFilterBar, {
    type ServiceLogLevel,
} from "../../../../components/admin/monitoring/microservices/logs/AdminServiceLogFilterBar";

import AdminServiceLogItem, {
    type AdminServiceLogItemData,
} from "../../../../components/admin/monitoring/microservices/logs/AdminServiceLogItem";

import AdminServiceLogDetailModal from "../../../../components/admin/monitoring/microservices/logs/AdminServiceLogDetailModal";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type LogsRoute =
    RouteProp<
        AdminStackParamList,
        "AdminServiceLogs"
    >;

const MOCK_LOGS: AdminServiceLogItemData[] =
    [
        {
            id:
                "LOG-1008",

            timestamp:
                "22:11:42.318",

            level:
                "ERROR",

            message:
                "Failed to process payment webhook because Booking service returned HTTP 503.",

            logger:
                "PaymentWebhookServiceImpl",

            traceId:
                "7ab9d84f12",

            requestId:
                "REQ-8821",

            stackTrace:
                "FeignException$ServiceUnavailable: [503] during [PUT] to [BOOKING-SERVICE]\n\tat feign.FeignException.serverErrorStatus(...)\n\tat PaymentWebhookServiceImpl.processWebhook(...)\n\tat PaymentWebhookController.receiveWebhook(...)",
        },

        {
            id:
                "LOG-1007",

            timestamp:
                "22:11:38.842",

            level:
                "WARN",

            message:
                "Booking service latency exceeded configured warning threshold: 540ms.",

            logger:
                "BookingClientHealthIndicator",

            traceId:
                "7ab9d84f12",
        },

        {
            id:
                "LOG-1006",

            timestamp:
                "22:11:35.120",

            level:
                "INFO",

            message:
                "Payment webhook received successfully with transaction reference TXN-88421.",

            logger:
                "PaymentWebhookController",

            requestId:
                "REQ-8821",
        },

        {
            id:
                "LOG-1005",

            timestamp:
                "22:10:58.201",

            level:
                "INFO",

            message:
                "Health check completed. Overall service status DEGRADED.",

            logger:
                "ActuatorHealthEndpoint",
        },

        {
            id:
                "LOG-1004",

            timestamp:
                "22:10:31.719",

            level:
                "WARN",

            message:
                "Heap usage reached 76% of configured maximum heap size.",

            logger:
                "JvmMemoryMonitor",
        },

        {
            id:
                "LOG-1003",

            timestamp:
                "22:09:48.075",

            level:
                "INFO",

            message:
                "Payment reconciliation scheduled job completed: 126 records checked.",

            logger:
                "PaymentReconciliationJob",
        },
    ];

export default function AdminServiceLogsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<LogsRoute>();

    const serviceName =
        route.params
            ?.serviceName ??
        "PAYMENT-SERVICE";

    const [
        selectedLevel,
        setSelectedLevel,
    ] =
        useState<ServiceLogLevel>(
            "ALL",
        );

    const [
        selectedLog,
        setSelectedLog,
    ] =
        useState<AdminServiceLogItemData | null>(
            null,
        );

    const filteredLogs =
        useMemo(() => {
            if (
                selectedLevel ===
                "ALL"
            ) {
                return MOCK_LOGS;
            }

            return MOCK_LOGS.filter(
                (log) =>
                    log.level ===
                    selectedLevel,
            );
        }, [
            selectedLevel,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Log service"
                subtitle={
                    serviceName
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <Text className="text-xl font-bold text-text">
                        Runtime logs
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi log gần
                        nhất của service,
                        lỗi runtime và
                        request liên quan.
                    </Text>
                </View>

                {/* Search */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Search service log",
                            );
                        }}
                        className="flex-1 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <Search
                            size={18}
                            color="#64748B"
                        />

                        <Text className="flex-1 text-sm text-text-secondary">
                            Tìm message,
                            trace ID,
                            request ID...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Refresh logs",
                            );
                        }}
                        className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                    >
                        <RefreshCw
                            size={18}
                            color="#587C8D"
                        />
                    </Pressable>
                </View>

                {/* Filter */}
                <View className="mb-5">
                    <AdminServiceLogFilterBar
                        value={
                            selectedLevel
                        }
                        onChange={
                            setSelectedLevel
                        }
                    />
                </View>

                {/* Result */}
                <View className="mb-3 flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-text">
                        {
                            filteredLogs.length
                        }{" "}
                        log
                    </Text>

                    <Text className="text-[11px] text-text-secondary">
                        Mới nhất trước
                    </Text>
                </View>

                {/* List */}
                <View className="mb-6 overflow-hidden rounded-xl border border-border bg-white">
                    {filteredLogs.map(
                        (
                            log,
                            index,
                        ) => (
                            <AdminServiceLogItem
                                key={
                                    log.id
                                }
                                log={
                                    log
                                }
                                onPress={() => {
                                    setSelectedLog(
                                        log,
                                    );
                                }}
                            />
                        ),
                    )}
                </View>
            </AdminScreenContainer>

            <AdminServiceLogDetailModal
                visible={
                    selectedLog !==
                    null
                }
                log={
                    selectedLog
                }
                onClose={() => {
                    setSelectedLog(
                        null,
                    );
                }}
            />
        </AdminLayout>
    );
}
