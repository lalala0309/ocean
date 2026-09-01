import {
    Activity,
    AlertTriangle,
    Clock3,
    TimerReset,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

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

import AdminTraceFilterBar, {
    type AdminTraceStatusFilter,
} from "../../../../components/admin/monitoring/tracing/AdminTraceFilterBar";

import AdminTraceItem, {
    type AdminTraceItemData,
} from "../../../../components/admin/monitoring/tracing/AdminTraceItem";

import AdminTraceMetricCard from "../../../../components/admin/monitoring/tracing/AdminTraceMetricCard";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type TraceSearchItem =
    AdminTraceItemData & {
        userId?: string;
        route: string;
    };

const TRACES: TraceSearchItem[] = [
    {
        traceId:
            "9cd842a101",

        method:
            "POST",

        endpoint:
            "/api/payments/**",

        status:
            "SLOW",

        duration:
            "624 ms",

        spanCount:
            7,

        serviceCount:
            4,

        paymentId:
            "PAY-20260811-0018",

        userId:
            "usr_31bc••••",

        route:
            "payment-service",

        path: [
            "API-GATEWAY",
            "PAYMENT-SERVICE",
            "MYSQL",
            "REDIS",
        ],

        createdAt:
            "2 phút trước",
    },

    {
        traceId:
            "10fe332cd8",

        method:
            "POST",

        endpoint:
            "/api/payments/**",

        status:
            "ERROR",

        duration:
            "5,01 s",

        spanCount:
            8,

        serviceCount:
            4,

        paymentId:
            "PAY-20260811-0019",

        userId:
            "usr_9f2a••••",

        route:
            "payment-service",

        path: [
            "API-GATEWAY",
            "PAYMENT-SERVICE",
            "MYSQL",
            "NOTIFICATION-SERVICE",
        ],

        createdAt:
            "6 phút trước",
    },

    {
        traceId:
            "77ca9152f1",

        method:
            "GET",

        endpoint:
            "/api/bookings/**",

        status:
            "SUCCESS",

        duration:
            "96 ms",

        spanCount:
            5,

        serviceCount:
            3,

        bookingId:
            "BKG-20260811-1024",

        userId:
            "usr_8aa1••••",

        route:
            "booking-service",

        path: [
            "API-GATEWAY",
            "BOOKING-SERVICE",
            "MYSQL",
        ],

        createdAt:
            "1 phút trước",
    },

    {
        traceId:
            "61ab9042df",

        method:
            "POST",

        endpoint:
            "/api/bookings",

        status:
            "TIMEOUT",

        duration:
            "5,00 s",

        spanCount:
            6,

        serviceCount:
            4,

        bookingId:
            "BKG-20260811-1029",

        userId:
            "usr_21fe••••",

        route:
            "booking-service",

        path: [
            "API-GATEWAY",
            "BOOKING-SERVICE",
            "PAYMENT-SERVICE",
            "MYSQL",
        ],

        createdAt:
            "9 phút trước",
    },
];

export default function AdminTracingScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        searchText,
        setSearchText,
    ] =
        useState("");

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState<AdminTraceStatusFilter>(
            "ALL",
        );

    const filteredTraces =
        useMemo(() => {
            const keyword =
                searchText
                    .trim()
                    .toLowerCase();

            return TRACES.filter(
                (trace) => {
                    const matchStatus =
                        statusFilter ===
                        "ALL" ||
                        trace.status ===
                        statusFilter;

                    const matchSearch =
                        keyword ===
                        "" ||
                        trace.traceId
                            .toLowerCase()
                            .includes(
                                keyword,
                            ) ||
                        trace.endpoint
                            .toLowerCase()
                            .includes(
                                keyword,
                            ) ||
                        trace.route
                            .toLowerCase()
                            .includes(
                                keyword,
                            ) ||
                        trace.bookingId
                            ?.toLowerCase()
                            .includes(
                                keyword,
                            ) ||
                        trace.paymentId
                            ?.toLowerCase()
                            .includes(
                                keyword,
                            ) ||
                        trace.userId
                            ?.toLowerCase()
                            .includes(
                                keyword,
                            );

                    return (
                        matchStatus &&
                        matchSearch
                    );
                },
            );
        }, [
            searchText,
            statusFilter,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Distributed Tracing"
                subtitle="Theo dõi hành trình request xuyên microservice"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Intro */}
                <View className="mb-5">
                    <Text className="text-xl font-bold text-text">
                        Trace Monitoring
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi request từ Gateway
                        qua các service, dependency
                        và tầng dữ liệu.
                    </Text>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Tình trạng trace gần nhất"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTraceMetricCard
                                title="Tổng trace"
                                value="1.842"
                                icon={
                                    Activity
                                }
                            />

                            <AdminTraceMetricCard
                                title="Trace chậm"
                                value="42"
                                note="2,3%"
                                icon={
                                    Clock3
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTraceMetricCard
                                title="Trace lỗi"
                                value="18"
                                note="0,9%"
                                icon={
                                    AlertTriangle
                                }
                                valueClassName="text-danger"
                            />

                            <AdminTraceMetricCard
                                title="Timeout"
                                value="7"
                                note="24 giờ"
                                icon={
                                    TimerReset
                                }
                                valueClassName="text-danger"
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Search + filter */}
                <AdminSection
                    title="Tìm kiếm & lọc"
                    description="Trace ID, Booking ID, Payment ID, userId hoặc route"
                >
                    <AdminTraceFilterBar
                        searchText={
                            searchText
                        }
                        onSearchChange={
                            setSearchText
                        }
                        status={
                            statusFilter
                        }
                        onStatusChange={
                            setStatusFilter
                        }
                    />
                </AdminSection>

                {/* Trace list */}
                <AdminSection
                    title="Trace gần đây"
                    description={`${filteredTraces.length} trace phù hợp`}
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {filteredTraces.length >
                            0 ? (
                            filteredTraces.map(
                                (
                                    trace,
                                    index,
                                ) => (
                                    <AdminTraceItem
                                        key={
                                            trace.traceId
                                        }
                                        trace={
                                            trace
                                        }
                                        showDivider={
                                            index !==
                                            filteredTraces.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminTraceDetail",
                                                {
                                                    traceId:
                                                        trace.traceId,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-8">
                                <Text className="text-center text-sm text-text-secondary">
                                    Không tìm thấy trace
                                    phù hợp.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
