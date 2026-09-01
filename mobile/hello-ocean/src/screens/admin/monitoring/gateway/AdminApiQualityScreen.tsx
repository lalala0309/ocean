import {
    Activity,
    Gauge,
    RefreshCw,
    RotateCcw,
    Timer,
    TriangleAlert,
    Zap,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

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

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminApiQualityScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chất lượng API"
                subtitle="Latency, lỗi và độ ổn định API"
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
                                API Quality
                            </Text>

                            <Text className="mt-2 text-sm leading-5 text-text-secondary">
                                Theo dõi mã phản
                                hồi, độ trễ,
                                timeout, retry và
                                trạng thái circuit
                                breaker.
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Refresh API quality",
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

                {/* Overall status */}
                <View className="mb-5 overflow-hidden rounded-xl border border-border bg-white">
                    <View className="flex-row items-center gap-3 px-4 py-4">
                        <View className="h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
                            <Activity
                                size={18}
                                color="#059669"
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-center gap-2">
                                <Text className="text-sm font-semibold text-text">
                                    Chất lượng tổng thể
                                </Text>

                                <View className="rounded-md bg-emerald-50 px-2 py-1">
                                    <Text className="text-[9px] font-bold text-success">
                                        STABLE
                                    </Text>
                                </View>
                            </View>

                            <Text className="mt-1 text-xs text-text-secondary">
                                Phần lớn API đang
                                hoạt động trong
                                ngưỡng bình thường
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row border-t border-border">
                        <QualityStatusValue
                            label="Healthy"
                            value="18"
                            valueClassName="text-success"
                            showDivider
                        />

                        <QualityStatusValue
                            label="Slow"
                            value="2"
                            valueClassName="text-[#587C8D]"
                            showDivider
                        />

                        <QualityStatusValue
                            label="Critical"
                            value="0"
                        />
                    </View>
                </View>

                {/* HTTP status */}
                <AdminSection
                    title="Phản hồi HTTP"
                    description="Phân bổ response trong 5 phút gần nhất"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <HttpStatusRow
                            code="2xx"
                            label="Thành công"
                            percent={98.2}
                            requests="41.342"
                            type="success"
                        />

                        <HttpStatusRow
                            code="4xx"
                            label="Lỗi phía client"
                            percent={1.3}
                            requests="547"
                            type="warning"
                        />

                        <HttpStatusRow
                            code="5xx"
                            label="Lỗi phía server"
                            percent={0.5}
                            requests="211"
                            type="danger"
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Latency */}
                <AdminSection
                    title="Độ trễ phản hồi"
                    description="Thời gian xử lý request của Gateway"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="Trung bình"
                                value="146 ms"
                                note="Average response"
                                icon={Timer}
                            />

                            <AdminGatewayMetricCard
                                title="p95"
                                value="420 ms"
                                note="95% request"
                                icon={Gauge}
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminGatewayMetricCard
                                title="p99"
                                value="780 ms"
                                note="99% request"
                                icon={Zap}
                                valueClassName="text-[#587C8D]"
                            />

                            <AdminGatewayMetricCard
                                title="Max"
                                value="1.84 s"
                                note="Cao nhất 5 phút"
                                icon={
                                    TriangleAlert
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Slow APIs */}
                <AdminSection
                    title="API phản hồi chậm"
                    description="Endpoint có p95 vượt ngưỡng theo dõi"
                    actionLabel="Xem tất cả"
                    onPressAction={() => {
                        console.log(
                            "Open slow APIs",
                        );
                    }}
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <QualityApiRow
                            method="POST"
                            path="/api/payments/create"
                            service="PAYMENT-SERVICE"
                            primaryLabel="p95"
                            primaryValue="620 ms"
                            secondary="1,2% lỗi"
                            status="SLOW"
                        />

                        <QualityApiRow
                            method="GET"
                            path="/api/recommendations/users/{id}"
                            service="RECOMMENDATION-SERVICE"
                            primaryLabel="p95"
                            primaryValue="548 ms"
                            secondary="0,8% lỗi"
                            status="SLOW"
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Error APIs */}
                <AdminSection
                    title="API có tỷ lệ lỗi cao"
                    description="Endpoint cần ưu tiên kiểm tra"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <QualityApiRow
                            method="POST"
                            path="/api/payments/webhook"
                            service="PAYMENT-SERVICE"
                            primaryLabel="Error"
                            primaryValue="3,4%"
                            secondary="5xx · 42 request"
                            status="WARNING"
                        />

                        <QualityApiRow
                            method="GET"
                            path="/api/search/home/discounted-services"
                            service="SEARCH-SERVICE"
                            primaryLabel="Error"
                            primaryValue="2,7%"
                            secondary="5xx · 31 request"
                            status="WARNING"
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Reliability */}
                <AdminSection
                    title="Độ ổn định"
                    description="Timeout, retry và giới hạn request"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <ReliabilityRow
                            icon={Timer}
                            title="Timeout"
                            value="18"
                            note="0,04% tổng request"
                        />

                        <ReliabilityRow
                            icon={RotateCcw}
                            title="Retry"
                            value="126"
                            note="92 request thành công sau retry"
                        />

                        <ReliabilityRow
                            icon={Gauge}
                            title="Rate limited"
                            value="84"
                            note="Request bị giới hạn"
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Circuit breaker */}
                <AdminSection
                    title="Circuit Breaker"
                    description="Trạng thái bảo vệ giữa các service"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <CircuitBreakerRow
                            service="PAYMENT-SERVICE"
                            status="CLOSED"
                            failureRate="8,2%"
                        />

                        <CircuitBreakerRow
                            service="BOOKING-SERVICE"
                            status="CLOSED"
                            failureRate="2,1%"
                        />

                        <CircuitBreakerRow
                            service="RECOMMENDATION-SERVICE"
                            status="HALF_OPEN"
                            failureRate="18,6%"
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Attention */}
                <View className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <View className="flex-row items-center gap-2">
                        <TriangleAlert
                            size={17}
                            color="#D97706"
                        />

                        <Text className="text-sm font-semibold text-amber-800">
                            Cần theo dõi
                        </Text>
                    </View>

                    <Text className="mt-2 text-xs leading-5 text-amber-800">
                        RECOMMENDATION-SERVICE
                        đang ở trạng thái
                        HALF_OPEN. Tỷ lệ lỗi
                        hiện tại cao hơn các
                        service còn lại.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   STATUS SUMMARY
========================= */

function QualityStatusValue({
    label,
    value,
    valueClassName = "text-text",
    showDivider = false,
}: {
    label: string;
    value: string;
    valueClassName?: string;
    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-3 py-3 ${showDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-[10px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-1 text-base font-bold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

/* =========================
   HTTP STATUS
========================= */

function HttpStatusRow({
    code,
    label,
    percent,
    requests,
    type,
    showDivider = true,
}: {
    code: string;
    label: string;
    percent: number;
    requests: string;
    type:
    | "success"
    | "warning"
    | "danger";
    showDivider?: boolean;
}) {
    const barClass =
        type === "success"
            ? "bg-success"
            : type === "danger"
                ? "bg-danger"
                : "bg-[#587C8D]";

    const textClass =
        type === "success"
            ? "text-success"
            : type === "danger"
                ? "text-danger"
                : "text-[#587C8D]";

    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-2">
                    <Text
                        className={`text-sm font-bold ${textClass}`}
                    >
                        {code}
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        {label}
                    </Text>
                </View>

                <View className="items-end">
                    <Text
                        className={`text-sm font-bold ${textClass}`}
                    >
                        {percent}%
                    </Text>

                    <Text className="mt-0.5 text-[9px] text-text-secondary">
                        {requests} request
                    </Text>
                </View>
            </View>

            <View className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <View
                    className={`h-full rounded-full ${barClass}`}
                    style={{
                        width:
                            `${Math.min(
                                100,
                                percent,
                            )}%`,
                    }}
                />
            </View>
        </View>
    );
}

/* =========================
   API QUALITY ROW
========================= */

function QualityApiRow({
    method,
    path,
    service,
    primaryLabel,
    primaryValue,
    secondary,
    status,
    showDivider = true,
}: {
    method: string;
    path: string;
    service: string;
    primaryLabel: string;
    primaryValue: string;
    secondary: string;
    status:
    | "SLOW"
    | "WARNING";
    showDivider?: boolean;
}) {
    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                        <Text className="text-[10px] font-bold text-[#587C8D]">
                            {method}
                        </Text>

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-xs font-semibold text-text"
                        >
                            {path}
                        </Text>
                    </View>

                    <Text
                        numberOfLines={1}
                        className="mt-1 text-[10px] text-text-secondary"
                    >
                        {service}
                    </Text>
                </View>

                <View className="rounded-md bg-amber-50 px-2 py-1">
                    <Text className="text-[9px] font-bold text-amber-700">
                        {status}
                    </Text>
                </View>
            </View>

            <View className="mt-3 flex-row items-center gap-4">
                <Text className="text-[10px] text-text-secondary">
                    {primaryLabel}{" "}
                    <Text className="font-semibold text-text">
                        {primaryValue}
                    </Text>
                </Text>

                <Text className="text-[10px] text-text-secondary">
                    {secondary}
                </Text>
            </View>
        </View>
    );
}

/* =========================
   RELIABILITY
========================= */

function ReliabilityRow({
    icon: Icon,
    title,
    value,
    note,
    showDivider = true,
}: {
    icon: typeof Timer;
    title: string;
    value: string;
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
                <Icon
                    size={16}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    {note}
                </Text>
            </View>

            <Text className="text-sm font-bold text-[#587C8D]">
                {value}
            </Text>
        </View>
    );
}

/* =========================
   CIRCUIT BREAKER
========================= */

function CircuitBreakerRow({
    service,
    status,
    failureRate,
    showDivider = true,
}: {
    service: string;
    status:
    | "CLOSED"
    | "OPEN"
    | "HALF_OPEN";
    failureRate: string;
    showDivider?: boolean;
}) {
    const isHealthy =
        status === "CLOSED";

    const isOpen =
        status === "OPEN";

    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View
                className={`h-2.5 w-2.5 rounded-full ${isHealthy
                    ? "bg-success"
                    : isOpen
                        ? "bg-danger"
                        : "bg-amber-500"
                    }`}
            />

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-xs font-semibold text-text"
                >
                    {service}
                </Text>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    Failure rate ·{" "}
                    {failureRate}
                </Text>
            </View>

            <View
                className={`rounded-md px-2 py-1 ${isHealthy
                    ? "bg-emerald-50"
                    : isOpen
                        ? "bg-red-50"
                        : "bg-amber-50"
                    }`}
            >
                <Text
                    className={`text-[9px] font-bold ${isHealthy
                        ? "text-success"
                        : isOpen
                            ? "text-danger"
                            : "text-amber-700"
                        }`}
                >
                    {status}
                </Text>
            </View>
        </View>
    );
}
