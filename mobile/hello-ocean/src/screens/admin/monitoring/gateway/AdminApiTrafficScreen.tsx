import {
    Activity,
    Globe2,
    RefreshCw,
    Wifi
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
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminGatewayMetricCard from "../../../../components/admin/monitoring/gateway/AdminGatewayMetricCard";

import AdminTrafficBarChart, {
    type TrafficChartPoint,
} from "../../../../components/admin/monitoring/gateway/traffic/AdminTrafficBarChart";

import AdminTrafficSourceRow from "../../../../components/admin/monitoring/gateway/traffic/AdminTrafficSourceRow";

import AdminTrafficTimeRange, {
    type TrafficTimeRange,
} from "../../../../components/admin/monitoring/gateway/traffic/AdminTrafficTimeRange";

import AdminTopApiItem from "../../../../components/admin/monitoring/gateway/traffic/AdminTopApiItem";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const CHART_DATA: Record<
    TrafficTimeRange,
    TrafficChartPoint[]
> = {
    "1H": [
        {
            label: "23:30",
            value: 620,
        },
        {
            label: "23:40",
            value: 710,
        },
        {
            label: "23:50",
            value: 685,
        },
        {
            label: "00:00",
            value: 812,
        },
        {
            label: "00:10",
            value: 790,
        },
        {
            label: "00:20",
            value: 842,
        },
    ],

    "24H": [
        {
            label: "00h",
            value: 4200,
        },
        {
            label: "04h",
            value: 2800,
        },
        {
            label: "08h",
            value: 7100,
        },
        {
            label: "12h",
            value: 9400,
        },
        {
            label: "16h",
            value: 8800,
        },
        {
            label: "20h",
            value: 10200,
        },
    ],

    "7D": [
        {
            label: "T2",
            value: 58400,
        },
        {
            label: "T3",
            value: 62100,
        },
        {
            label: "T4",
            value: 60300,
        },
        {
            label: "T5",
            value: 67100,
        },
        {
            label: "T6",
            value: 71500,
        },
        {
            label: "T7",
            value: 79200,
        },
        {
            label: "CN",
            value: 68400,
        },
    ],

    "30D": [
        {
            label: "Tuần 1",
            value: 268000,
        },
        {
            label: "Tuần 2",
            value: 291000,
        },
        {
            label: "Tuần 3",
            value: 312000,
        },
        {
            label: "Tuần 4",
            value: 338000,
        },
    ],
};

export default function AdminApiTrafficScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        range,
        setRange,
    ] =
        useState<TrafficTimeRange>(
            "24H",
        );

    const chartData =
        useMemo(
            () =>
                CHART_DATA[
                range
                ],
            [range],
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Lưu lượng truy cập"
                subtitle="Traffic qua API Gateway"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Heading */}
                <View className="mb-5">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xl font-bold text-text">
                                API Traffic
                            </Text>

                            <Text className="mt-2 text-sm leading-5 text-text-secondary">
                                Phân tích request
                                theo thời gian,
                                route, nguồn truy
                                cập và vai trò.
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Refresh traffic",
                                );
                            }}
                            className="h-10 w-10 items-center justify-center rounded-lg border border-border bg-white active:bg-cream"
                        >
                            <RefreshCw
                                size={17}
                                color="#587C8D"
                            />
                        </Pressable>
                    </View>
                </View>

                {/* Range */}
                <View className="mb-5">
                    <AdminTrafficTimeRange
                        value={
                            range
                        }
                        onChange={
                            setRange
                        }
                    />
                </View>

                {/* Summary */}
                <AdminSection
                    title="Tổng quan lưu lượng"
                    description="Traffic trong khoảng thời gian đã chọn"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Tổng request"
                                value="1,24M"
                                note="Tất cả route"
                                icon={
                                    Activity
                                }
                            />

                            <AdminGatewayMetricCard
                                title="Trung bình"
                                value="8.420/min"
                                note="Request mỗi phút"
                                icon={
                                    Wifi
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Bandwidth vào"
                                value="4,8 GB"
                                note="Incoming traffic"
                            />

                            <AdminGatewayMetricCard
                                title="Bandwidth ra"
                                value="12,6 GB"
                                note="Outgoing traffic"
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Chart */}
                <AdminSection
                    title="Request theo thời gian"
                    description="Biến động lưu lượng Gateway"
                >
                    <AdminTrafficBarChart
                        data={
                            chartData
                        }
                    />
                </AdminSection>

                {/* Top API */}
                <AdminSection
                    title="Top API"
                    description="Endpoint được gọi nhiều nhất"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminTopApiItem
                            rank={1}
                            method="GET"
                            path="/api/search/home"
                            requests="184.220"
                            percent="14,8%"
                        />

                        <AdminTopApiItem
                            rank={2}
                            method="GET"
                            path="/api/bookings"
                            requests="146.840"
                            percent="11,8%"
                        />

                        <AdminTopApiItem
                            rank={3}
                            method="POST"
                            path="/api/auth/login"
                            requests="112.640"
                            percent="9,1%"
                        />

                        <AdminTopApiItem
                            rank={4}
                            method="GET"
                            path="/api/users/profile"
                            requests="98.310"
                            percent="7,9%"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Platform */}
                <AdminSection
                    title="Nguồn truy cập"
                    description="Phân bổ request theo nền tảng"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminTrafficSourceRow
                            label="Mobile"
                            value="756.000"
                            percent={61}
                        />

                        <AdminTrafficSourceRow
                            label="Web"
                            value="484.000"
                            percent={39}
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Roles */}
                <AdminSection
                    title="Theo vai trò"
                    description="Request theo nhóm tài khoản"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminTrafficSourceRow
                            label="Customer"
                            value="670.000"
                            percent={54}
                        />

                        <AdminTrafficSourceRow
                            label="Provider"
                            value="285.000"
                            percent={23}
                        />

                        <AdminTrafficSourceRow
                            label="Staff"
                            value="174.000"
                            percent={14}
                        />

                        <AdminTrafficSourceRow
                            label="Admin"
                            value="111.000"
                            percent={9}
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* IP */}
                <AdminSection
                    title="IP có lưu lượng cao"
                    description="Nguồn IP tạo nhiều request nhất"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <IpTrafficRow
                            ip="192.168.1.25"
                            requests="18.420"
                            note="Mobile · Customer"
                        />

                        <IpTrafficRow
                            ip="192.168.1.18"
                            requests="14.260"
                            note="Web · Provider"
                        />

                        <IpTrafficRow
                            ip="192.168.1.33"
                            requests="11.840"
                            note="Mobile · Customer"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function IpTrafficRow({
    ip,
    requests,
    note,
    showDivider = true,
}: {
    ip: string;

    requests: string;

    note: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                <Globe2
                    size={16}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {ip}
                </Text>

                <Text className="mt-1 text-[11px] text-text-secondary">
                    {note}
                </Text>
            </View>

            <Text className="text-xs font-semibold text-[#587C8D]">
                {requests}
            </Text>
        </View>
    );
}
