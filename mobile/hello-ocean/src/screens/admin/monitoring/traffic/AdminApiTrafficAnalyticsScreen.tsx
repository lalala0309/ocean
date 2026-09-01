import {
    Activity,
    Gauge,
    Timer,
    TriangleAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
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
import AdminTrafficAdvancedFilterModal, {
    type TrafficAdvancedFilter,
} from "../../../../components/admin/monitoring/traffic/AdminTrafficAdvancedFilterModal";
import AdminTrafficFilterBar, {
    type TrafficTimeRange,
} from "../../../../components/admin/monitoring/traffic/AdminTrafficFilterBar";
import AdminTrafficMetricCard from "../../../../components/admin/monitoring/traffic/AdminTrafficMetricCard";
import AdminTrafficTrendChart from "../../../../components/admin/monitoring/traffic/AdminTrafficTrendChart";

import AdminTrafficApiItem, {
    type TrafficApiItemData,
} from "../../../../components/admin/monitoring/traffic/AdminTrafficApiItem";

import AdminTrafficConsumerItem from "../../../../components/admin/monitoring/traffic/AdminTrafficConsumerItem";

import AdminTrafficAnomalyItem from "../../../../components/admin/monitoring/traffic/AdminTrafficAnomalyItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type ApiMode =
    | "MOST_CALLED"
    | "SLOWEST"
    | "ERROR";

const API_ITEMS: TrafficApiItemData[] = [
    {
        id: "api-01",

        method: "POST",

        endpoint:
            "/api/auth/login",

        service:
            "AUTH-SERVICE",

        requests:
            "28.421",

        avgLatency:
            "82 ms",

        p95:
            "178 ms",

        errorRate:
            "1,2%",
    },

    {
        id: "api-02",

        method: "GET",

        endpoint:
            "/api/bookings/**",

        service:
            "BOOKING-SERVICE",

        requests:
            "21.806",

        avgLatency:
            "104 ms",

        p95:
            "214 ms",

        errorRate:
            "0,9%",
    },

    {
        id: "api-03",

        method: "POST",

        endpoint:
            "/api/payments/**",

        service:
            "PAYMENT-SERVICE",

        requests:
            "17.921",

        avgLatency:
            "168 ms",

        p95:
            "420 ms",

        errorRate:
            "2,8%",
    },
];

export default function AdminApiTrafficAnalyticsScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        timeRange,
        setTimeRange,
    ] =
        useState<TrafficTimeRange>(
            "24H",
        );

    const [
        apiMode,
        setApiMode,
    ] =
        useState<ApiMode>(
            "MOST_CALLED",
        );

    const [
        filterVisible,
        setFilterVisible,
    ] =
        useState(false);

    const [
        filters,
        setFilters,
    ] =
        useState<TrafficAdvancedFilter>({
            service:
                "ALL",

            endpoint:
                "",

            method:
                "ALL",

            status:
                "ALL",
        });

    const activeFilterCount =
        [
            filters.service !==
            "ALL",

            filters.endpoint.trim()
                .length > 0,

            filters.method !==
            "ALL",

            filters.status !==
            "ALL",
        ].filter(
            Boolean,
        ).length;

    const filteredApiItems =
        API_ITEMS.filter(
            (item) => {
                const matchService =
                    filters.service ===
                    "ALL" ||
                    item.service ===
                    filters.service;

                const matchEndpoint =
                    filters.endpoint.trim() ===
                    "" ||
                    item.endpoint
                        .toLowerCase()
                        .includes(
                            filters.endpoint
                                .trim()
                                .toLowerCase(),
                        );

                const matchMethod =
                    filters.method ===
                    "ALL" ||
                    item.method ===
                    filters.method;

                return (
                    matchService &&
                    matchEndpoint &&
                    matchMethod
                );
            },
        );
    return (
        <AdminLayout>
            <AdminPageHeader
                title="API Traffic Analytics"
                subtitle="Phân tích lưu lượng API Gateway"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Filter */}
                <View className="mb-5">
                    <AdminTrafficFilterBar
                        value={
                            timeRange
                        }
                        onChange={
                            setTimeRange
                        }
                        activeFilterCount={
                            activeFilterCount
                        }
                        onOpenFilters={() => {
                            setFilterVisible(
                                true,
                            );
                        }}
                    />
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan lưu lượng"
                    description="Chỉ số tổng hợp trong khoảng thời gian đã chọn"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="Tổng request"
                                value="1,28M"
                                note="24 giờ gần nhất"
                                icon={
                                    Activity
                                }
                            />

                            <AdminTrafficMetricCard
                                title="Throughput"
                                value="892 req/s"
                                note="Trung bình"
                                icon={
                                    Gauge
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="Avg latency"
                                value="126 ms"
                                icon={
                                    Timer
                                }
                            />

                            <AdminTrafficMetricCard
                                title="Error rate"
                                value="1,4%"
                                note="4xx + 5xx"
                                icon={
                                    TriangleAlert
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminTrafficMetricCard
                                title="p95"
                                value="318 ms"
                            />

                            <AdminTrafficMetricCard
                                title="p99"
                                value="704 ms"
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Xu hướng lưu lượng"
                    description="Request, latency và lỗi theo thời gian"
                >
                    <AdminTrafficTrendChart
                        range={
                            timeRange
                        }
                    />
                </AdminSection>

                {/* HTTP */}
                <AdminSection
                    title="HTTP Status"
                    description="Phân bổ response từ Gateway"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <StatusRow
                            label="2xx"
                            value="97,6%"
                            count="1,25M"
                            valueClassName="text-success"
                        />

                        <StatusRow
                            label="4xx"
                            value="1,7%"
                            count="21.760"
                            valueClassName="text-[#587C8D]"
                        />

                        <StatusRow
                            label="5xx"
                            value="0,7%"
                            count="8.960"
                            valueClassName="text-danger"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* API analytics */}
                <AdminSection
                    title="Phân tích API"
                    description="API có lưu lượng, độ trễ hoặc tỷ lệ lỗi đáng chú ý"
                >
                    <View className="mb-3 flex-row gap-2">
                        <ModeButton
                            label="Gọi nhiều"
                            active={
                                apiMode ===
                                "MOST_CALLED"
                            }
                            onPress={() => {
                                setApiMode(
                                    "MOST_CALLED",
                                );
                            }}
                        />

                        <ModeButton
                            label="Chậm nhất"
                            active={
                                apiMode ===
                                "SLOWEST"
                            }
                            onPress={() => {
                                setApiMode(
                                    "SLOWEST",
                                );
                            }}
                        />

                        <ModeButton
                            label="Lỗi nhiều"
                            active={
                                apiMode ===
                                "ERROR"
                            }
                            onPress={() => {
                                setApiMode(
                                    "ERROR",
                                );
                            }}
                        />
                    </View>

                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {filteredApiItems.length >
                            0 ? (
                            filteredApiItems.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <AdminTrafficApiItem
                                        key={
                                            item.id
                                        }
                                        item={
                                            item
                                        }
                                        rank={
                                            index + 1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminApiTrafficDetail",
                                                {
                                                    apiId:
                                                        item.id,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-8">
                                <Text className="text-center text-sm text-text-secondary">
                                    Không có API phù hợp
                                    với bộ lọc hiện tại.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Client */}
                <AdminSection
                    title="Nguồn truy cập"
                    description="Phân bố lưu lượng theo loại client"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <DistributionRow
                            label="Mobile"
                            value="64%"
                            note="819K requests"
                        />

                        <DistributionRow
                            label="Web"
                            value="36%"
                            note="461K requests"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* OS */}
                <AdminSection
                    title="Hệ điều hành"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <DistributionRow
                            label="Android"
                            value="38%"
                        />

                        <DistributionRow
                            label="iOS"
                            value="26%"
                        />

                        <DistributionRow
                            label="Windows"
                            value="24%"
                        />

                        <DistributionRow
                            label="Khác"
                            value="12%"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Version */}
                <AdminSection
                    title="Phiên bản ứng dụng"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <DistributionRow
                            label="Ocean 1.4.2"
                            value="51%"
                        />

                        <DistributionRow
                            label="Ocean 1.4.1"
                            value="31%"
                        />

                        <DistributionRow
                            label="Phiên bản khác"
                            value="18%"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Roles */}
                <AdminSection
                    title="Vai trò"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <DistributionRow
                            label="Customer"
                            value="54%"
                        />

                        <DistributionRow
                            label="Provider"
                            value="27%"
                        />

                        <DistributionRow
                            label="Staff"
                            value="12%"
                        />

                        <DistributionRow
                            label="Admin"
                            value="7%"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Consumers */}
                <AdminSection
                    title="Top IP"
                    description="IP tạo nhiều request nhất"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficConsumerItem
                            rank={1}
                            title="113.161.82.***"
                            requests="48.291"
                            percentage="3,8%"
                        />

                        <AdminTrafficConsumerItem
                            rank={2}
                            title="14.241.***.***"
                            requests="39.182"
                            percentage="3,1%"
                        />

                        <AdminTrafficConsumerItem
                            rank={3}
                            title="171.244.***.***"
                            requests="31.806"
                            percentage="2,5%"
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Top tài khoản"
                    description="Định danh đã được ẩn/băm"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficConsumerItem
                            rank={1}
                            title="usr_9f2a••••"
                            subtitle="CUSTOMER"
                            requests="12.821"
                            percentage="1,0%"
                        />

                        <AdminTrafficConsumerItem
                            rank={2}
                            title="usr_31bc••••"
                            subtitle="PROVIDER"
                            requests="9.442"
                            percentage="0,7%"
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Top User-Agent"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficConsumerItem
                            rank={1}
                            title="OceanMobile/1.4.2"
                            subtitle="iOS / Android"
                            requests="518K"
                            percentage="40,5%"
                        />

                        <AdminTrafficConsumerItem
                            rank={2}
                            title="Chrome 151"
                            subtitle="Web"
                            requests="294K"
                            percentage="23,0%"
                        />
                    </View>
                </AdminSection>

                {/* Anomaly */}
                <AdminSection
                    title="Bất thường lưu lượng"
                    description="Spike và route vượt ngưỡng phát hiện trong khoảng thời gian đã chọn"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <AdminTrafficAnomalyItem
                            level="CRITICAL"
                            title="Traffic spike · payment-service"
                            description="Request tăng 78% trong 10 phút và vượt ngưỡng cảnh báo."
                            time="3 phút"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiTrafficAnomalyDetail",
                                    {
                                        anomalyId: "anomaly-01",
                                    },
                                );
                            }}
                        />

                        <AdminTrafficAnomalyItem
                            level="WARNING"
                            title="Latency tăng · /api/payments/**"
                            description="p95 tăng từ 214 ms lên 420 ms."
                            time="12 phút"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiTrafficAnomalyDetail",
                                    {
                                        anomalyId: "anomaly-02",
                                    },
                                );
                            }}
                        />

                        <AdminTrafficAnomalyItem
                            level="WARNING"
                            title="5xx tăng · booking-service"
                            description="Tỷ lệ 5xx cao hơn mức trung bình của 24 giờ."
                            time="28 phút"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiTrafficAnomalyDetail",
                                    {
                                        anomalyId: "anomaly-03",
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
            <AdminTrafficAdvancedFilterModal
                visible={
                    filterVisible
                }
                value={
                    filters
                }
                onChange={
                    setFilters
                }
                onClose={() => {
                    setFilterVisible(
                        false,
                    );
                }}
                onReset={() => {
                    setFilters({
                        service:
                            "ALL",

                        endpoint:
                            "",

                        method:
                            "ALL",

                        status:
                            "ALL",
                    });
                }}
                onApply={() => {
                    console.log(
                        "APPLY TRAFFIC FILTER:",
                        filters,
                    );

                    setFilterVisible(
                        false,
                    );
                }}
            />
        </AdminLayout>
    );
}

function ModeButton({
    label,
    active,
    onPress,
}: {
    label: string;
    active: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-1 items-center rounded-md border py-2.5 ${active
                ? "border-[#587C8D] bg-[#587C8D]"
                : "border-border bg-white"
                }`}
        >
            <Text
                className={`text-[10px] font-semibold ${active
                    ? "text-white"
                    : "text-text-secondary"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function StatusRow({
    label,
    value,
    count,
    valueClassName,
    showDivider = true,
}: {
    label: string;
    value: string;
    count: string;
    valueClassName: string;
    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="w-12 text-xs font-semibold text-text">
                {label}
            </Text>

            <Text className="flex-1 text-xs text-text-secondary">
                {count}
            </Text>

            <Text
                className={`text-sm font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

function DistributionRow({
    label,
    value,
    note,
    showDivider = true,
}: {
    label: string;
    value: string;
    note?: string;
    showDivider?: boolean;
}) {
    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-xs font-medium text-text">
                        {label}
                    </Text>

                    {note && (
                        <Text className="mt-1 text-[9px] text-text-secondary">
                            {note}
                        </Text>
                    )}
                </View>

                <Text className="text-sm font-semibold text-[#587C8D]">
                    {value}
                </Text>
            </View>

            <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky">
                <View
                    className="h-full rounded-full bg-[#587C8D]"
                    style={{
                        width: value,
                    }}
                />
            </View>
        </View>
    );
}
