import {
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    Text,
    View,
} from "react-native";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";

import AdminSection from "../../../components/admin/AdminSection";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminBusinessDateRangePicker, {
    type BusinessReportPeriod,
} from "../../../components/admin/business-reports/AdminBusinessDateRangePicker";

import AdminBusinessReportSummary from "../../../components/admin/business-reports/AdminBusinessReportSummary";

import AdminBusinessMetricRow from "../../../components/admin/business-reports/AdminBusinessMetricRow";

import AdminBusinessBarChart from "../../../components/admin/business-reports/AdminBusinessBarChart";

import AdminBusinessRankingItem from "../../../components/admin/business-reports/AdminBusinessRankingItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

/* =========================
   CHART DATA
========================= */

const BOOKING_CHART = [
    {
        label: "T2",
        value: 328,
    },
    {
        label: "T3",
        value: 382,
    },
    {
        label: "T4",
        value: 354,
    },
    {
        label: "T5",
        value: 421,
    },
    {
        label: "T6",
        value: 486,
    },
    {
        label: "T7",
        value: 532,
    },
    {
        label: "CN",
        value: 481,
    },
];

const REVENUE_CHART = [
    {
        label: "T2",
        value: 46,
        displayValue:
            "46M",
    },
    {
        label: "T3",
        value: 52,
        displayValue:
            "52M",
    },
    {
        label: "T4",
        value: 49,
        displayValue:
            "49M",
    },
    {
        label: "T5",
        value: 61,
        displayValue:
            "61M",
    },
    {
        label: "T6",
        value: 68,
        displayValue:
            "68M",
    },
    {
        label: "T7",
        value: 79,
        displayValue:
            "79M",
    },
    {
        label: "CN",
        value: 73,
        displayValue:
            "73M",
    },
];

/* =========================
   SCREEN
========================= */

export default function AdminBusinessReportsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedPeriod,
        setSelectedPeriod,
    ] =
        useState<BusinessReportPeriod>(
            "30D",
        );

    const [
        startDate,
        setStartDate,
    ] = useState(() => {
        const date =
            new Date();

        date.setDate(
            date.getDate() -
            29,
        );

        date.setHours(
            0,
            0,
            0,
            0,
        );

        return date;
    });

    const [
        endDate,
        setEndDate,
    ] = useState(() => {
        const date =
            new Date();

        date.setHours(
            23,
            59,
            59,
            999,
        );

        return date;
    });

    const handleDateRangeChange =
        (data: {
            startDate:
            Date;

            endDate:
            Date;

            period:
            BusinessReportPeriod;
        }) => {
            setStartDate(
                data.startDate,
            );

            setEndDate(
                data.endDate,
            );

            setSelectedPeriod(
                data.period,
            );

            console.log(
                "REPORT RANGE:",
                {
                    startDate:
                        data.startDate,
                    endDate:
                        data.endDate,
                    period:
                        data.period,
                },
            );
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Báo cáo nghiệp vụ"
                subtitle="Tổng hợp hoạt động vận hành Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Title */}
                <View className="mb-5">
                    <Text className="text-2xl font-black text-text">
                        Báo cáo nghiệp vụ
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi người
                        dùng, Booking,
                        giao dịch, doanh
                        thu và chất lượng
                        vận hành trong
                        khoảng thời gian
                        được chọn.
                    </Text>
                </View>

                {/* Date Range */}
                <AdminSection
                    title="Khoảng thời gian"
                    description="Chọn nhanh hoặc thiết lập ngày bắt đầu và kết thúc"
                >
                    <AdminBusinessDateRangePicker
                        startDate={
                            startDate
                        }
                        endDate={
                            endDate
                        }
                        selectedPeriod={
                            selectedPeriod
                        }
                        onChange={
                            handleDateRangeChange
                        }
                    />
                </AdminSection>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Các chỉ số chính trong khoảng thời gian đã chọn"
                >
                    <AdminBusinessReportSummary />
                </AdminSection>

                {/* Booking */}
                <AdminSection
                    title="Booking"
                    description="Số lượng và trạng thái Booking"
                >
                    <AdminBusinessBarChart
                        data={
                            BOOKING_CHART
                        }
                    />

                    <View className="mt-3 overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessMetricRow
                            label="Tổng Booking"
                            description="Booking phát sinh trong kỳ"
                            value="3.284"
                        />

                        <AdminBusinessMetricRow
                            label="Hoàn thành"
                            description="Booking đã hoàn tất dịch vụ"
                            value="89,6%"
                        />

                        <AdminBusinessMetricRow
                            label="Đã hủy"
                            description="Booking bị hủy"
                            value="6,8%"
                        />

                        <AdminBusinessMetricRow
                            label="Tranh chấp"
                            description="Booking phát sinh tranh chấp"
                            value="1,4%"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Revenue */}
                <AdminSection
                    title="Doanh thu & thanh toán"
                    description="Giá trị giao dịch trong khoảng thời gian đã chọn"
                >
                    <AdminBusinessBarChart
                        data={
                            REVENUE_CHART
                        }
                    />

                    <View className="mt-3 overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessMetricRow
                            label="Tổng GMV"
                            description="Tổng giá trị Booking"
                            value="428,6M"
                        />

                        <AdminBusinessMetricRow
                            label="Thanh toán Online"
                            value="71%"
                        />

                        <AdminBusinessMetricRow
                            label="Thanh toán COD"
                            value="29%"
                        />

                        <AdminBusinessMetricRow
                            label="Hoàn tiền"
                            description="Tổng giá trị hoàn tiền"
                            value="18,4M"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Users */}
                <AdminSection
                    title="Người dùng"
                    description="Tình hình hoạt động tài khoản"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessMetricRow
                            label="Tổng tài khoản"
                            value="12.542"
                        />

                        <AdminBusinessMetricRow
                            label="Đăng ký mới"
                            description="Tài khoản mới trong kỳ"
                            value="+386"
                        />

                        <AdminBusinessMetricRow
                            label="Đang hoạt động"
                            description="Có hoạt động trong kỳ"
                            value="8.946"
                        />

                        <AdminBusinessMetricRow
                            label="Đang bị hạn chế"
                            description="Khóa hoặc hạn chế chức năng"
                            value="37"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Providers */}
                <AdminSection
                    title="Nhà cung cấp"
                    description="Hiệu suất hoạt động của đối tác"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessMetricRow
                            label="Tổng nhà cung cấp"
                            value="253"
                        />

                        <AdminBusinessMetricRow
                            label="Đang hoạt động"
                            value="218"
                        />

                        <AdminBusinessMetricRow
                            label="Tỷ lệ nhận Booking"
                            value="92,1%"
                        />

                        <AdminBusinessMetricRow
                            label="Đánh giá trung bình"
                            value="4,62 / 5"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Quality */}
                <AdminSection
                    title="Chất lượng vận hành"
                    description="Các chỉ số rủi ro và chất lượng dịch vụ"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessMetricRow
                            label="Tỷ lệ hoàn thành"
                            value="89,6%"
                        />

                        <AdminBusinessMetricRow
                            label="Khiếu nại & tranh chấp"
                            value="50"
                        />

                        <AdminBusinessMetricRow
                            label="BOOM / No-show"
                            value="0,8%"
                        />

                        <AdminBusinessMetricRow
                            label="Đánh giá trung bình"
                            value="4,62 / 5"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Ranking */}
                <AdminSection
                    title="Nhà cung cấp nổi bật"
                    description="Xếp theo số Booking hoàn thành trong kỳ"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessRankingItem
                            rank={1}
                            title="Minh Anh Home Care"
                            description="184 Booking hoàn thành"
                            value="4,9 ★"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderDetail",
                                    {
                                        providerId:
                                            201,
                                    },
                                );
                            }}
                        />

                        <AdminBusinessRankingItem
                            rank={2}
                            title="HomeFix"
                            description="163 Booking hoàn thành"
                            value="4,8 ★"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderDetail",
                                    {
                                        providerId:
                                            205,
                                    },
                                );
                            }}
                        />

                        <AdminBusinessRankingItem
                            rank={3}
                            title="Ocean Cleaning"
                            description="149 Booking hoàn thành"
                            value="4,8 ★"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderDetail",
                                    {
                                        providerId:
                                            209,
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
