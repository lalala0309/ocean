import {
    Activity,
    Ban,
    KeyRound,
    ShieldCheck,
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

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminGatewaySecurityMetricCard from "../../../../components/admin/monitoring/gateway-security/AdminGatewaySecurityMetricCard";

import AdminGatewaySecurityEventItem, {
    type AdminGatewaySecurityEventData,
} from "../../../../components/admin/monitoring/gateway-security/AdminGatewaySecurityEventItem";

import AdminGatewayIpItem, {
    type AdminGatewayIpData,
} from "../../../../components/admin/monitoring/gateway-security/AdminGatewayIpItem";

import AdminGatewayRateLimitItem, {
    type AdminGatewayRateLimitData,
} from "../../../../components/admin/monitoring/gateway-security/AdminGatewayRateLimitItem";

import AdminGatewaySecurityFilterBar, {
    type GatewaySecurityFilter,
} from "../../../../components/admin/monitoring/gateway-security/AdminGatewaySecurityFilterBar";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const EVENTS: AdminGatewaySecurityEventData[] = [
    {
        id:
            "gateway-event-01",

        type:
            "JWT_INVALID",

        title:
            "JWT không hợp lệ",

        description:
            "Request bị từ chối do chữ ký JWT không hợp lệ.",

        severity:
            "WARNING",

        ip:
            "172.20.10.21",

        route:
            "/api/bookings/103",

        method:
            "GET",

        statusCode:
            401,

        occurredAt:
            "2 phút trước",
    },

    {
        id:
            "gateway-event-02",

        type:
            "RATE_LIMIT",

        title:
            "Rate limit vượt ngưỡng",

        description:
            "IP gửi số lượng request vượt giới hạn cấu hình trên route đăng nhập.",

        severity:
            "CRITICAL",

        ip:
            "172.20.10.42",

        route:
            "/api/auth/login",

        method:
            "POST",

        statusCode:
            429,

        occurredAt:
            "5 phút trước",
    },

    {
        id:
            "gateway-event-03",

        type:
            "ACCESS_DENIED",

        title:
            "Access denied",

        description:
            "Role hiện tại không có quyền truy cập endpoint quản trị.",

        severity:
            "INFO",

        ip:
            "172.20.10.18",

        route:
            "/api/admin/users",

        method:
            "GET",

        statusCode:
            403,

        occurredAt:
            "11 phút trước",
    },

    {
        id:
            "gateway-event-04",

        type:
            "SUSPICIOUS_REQUEST",

        title:
            "Request pattern bất thường",

        description:
            "Một IP gửi request tới nhiều endpoint trong thời gian ngắn.",

        severity:
            "WARNING",

        ip:
            "172.20.10.77",

        route:
            "/api/**",

        method:
            "MULTI",

        statusCode:
            403,

        occurredAt:
            "14 phút trước",
    },
];

const IPS: AdminGatewayIpData[] = [
    {
        id:
            "ip-01",

        ip:
            "172.20.10.42",

        requestCount:
            "1.842",

        blockedCount:
            284,

        failedAuth:
            118,

        rateLimitHits:
            146,

        risk:
            "BLOCKED",

        lastSeen:
            "1 phút trước",
    },

    {
        id:
            "ip-02",

        ip:
            "172.20.10.77",

        requestCount:
            "984",

        blockedCount:
            42,

        failedAuth:
            18,

        rateLimitHits:
            28,

        risk:
            "SUSPICIOUS",

        lastSeen:
            "3 phút trước",
    },

    {
        id:
            "ip-03",

        ip:
            "172.20.10.21",

        requestCount:
            "428",

        blockedCount:
            2,

        failedAuth:
            3,

        rateLimitHits:
            0,

        risk:
            "NORMAL",

        lastSeen:
            "Vừa cập nhật",
    },
];

const RATE_LIMITS: AdminGatewayRateLimitData[] = [
    {
        id:
            "rate-login",

        route:
            "/api/auth/login",

        method:
            "POST",

        requests:
            842,

        limit:
            600,

        blocked:
            242,

        usagePercent:
            100,

        status:
            "EXCEEDED",
    },

    {
        id:
            "rate-search",

        route:
            "/api/search/**",

        method:
            "GET",

        requests:
            720,

        limit:
            1000,

        blocked:
            0,

        usagePercent:
            72,

        status:
            "NORMAL",
    },

    {
        id:
            "rate-booking",

        route:
            "/api/bookings/**",

        method:
            "MULTI",

        requests:
            870,

        limit:
            1000,

        blocked:
            18,

        usagePercent:
            87,

        status:
            "WARNING",
    },
];

export default function AdminGatewaySecurityScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        filter,
        setFilter,
    ] =
        useState<GatewaySecurityFilter>(
            "ALL",
        );

    const filteredEvents =
        useMemo(
            () =>
                EVENTS.filter(
                    (item) => {
                        if (
                            filter ===
                            "ALL"
                        ) {
                            return true;
                        }

                        if (
                            filter ===
                            "JWT"
                        ) {
                            return (
                                item.type ===
                                "JWT_INVALID" ||
                                item.type ===
                                "JWT_EXPIRED" ||
                                item.type ===
                                "MISSING_TOKEN"
                            );
                        }

                        if (
                            filter ===
                            "RATE_LIMIT"
                        ) {
                            return (
                                item.type ===
                                "RATE_LIMIT"
                            );
                        }

                        if (
                            filter ===
                            "ACCESS"
                        ) {
                            return (
                                item.type ===
                                "ACCESS_DENIED"
                            );
                        }

                        return (
                            item.type ===
                            "SUSPICIOUS_REQUEST"
                        );
                    },
                ),
            [filter],
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Gateway Security"
                subtitle="JWT, rate limit, IP và request bất thường"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <Text className="text-xl font-semibold text-text">
                        API Protection
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi các request bị từ
                        chối hoặc có hành vi bất thường
                        tại API Gateway.
                    </Text>
                </View>

                <AdminSection
                    title="Tổng quan"
                    description="Security signals trong 24 giờ"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminGatewaySecurityMetricCard
                                title="Blocked"
                                value="346"
                                note="Requests"
                                icon={Ban}
                                valueClassName="text-amber-700"
                            />

                            <AdminGatewaySecurityMetricCard
                                title="JWT failures"
                                value="124"
                                note="Authentication"
                                icon={KeyRound}
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminGatewaySecurityMetricCard
                                title="Rate limit"
                                value="164"
                                note="Violations"
                                icon={Activity}
                                valueClassName="text-amber-700"
                            />

                            <AdminGatewaySecurityMetricCard
                                title="Suspicious IP"
                                value="2"
                                note="Under watch"
                                icon={ShieldCheck}
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bộ lọc"
                    description="Lọc security event theo loại"
                >
                    <AdminGatewaySecurityFilterBar
                        value={filter}
                        onChange={
                            setFilter
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Security Events"
                    description={`${filteredEvents.length} sự kiện phù hợp`}
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {filteredEvents.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminGatewaySecurityEventItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        filteredEvents.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminGatewaySecurityEventDetail",
                                            {
                                                eventId:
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
                    title="Rate Limit"
                    description="Mức sử dụng giới hạn theo route"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {RATE_LIMITS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminGatewayRateLimitItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        RATE_LIMITS.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="IP Monitoring"
                    description="Các IP có lưu lượng hoặc hành vi đáng chú ý"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {IPS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminGatewayIpItem
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        IPS.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Protection Rules"
                    description="Quy tắc bảo vệ đang áp dụng tại Gateway"
                >
                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminGatewayProtectionRuleForm",
                                {},
                            );
                        }}
                        className="rounded-lg border border-border bg-white px-4 py-4 active:bg-cream"
                    >
                        <Text className="text-sm font-medium text-text">
                            Quản lý Protection Rules
                        </Text>

                        <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                            Rate limit, IP rule và
                            chính sách bảo vệ route.
                        </Text>
                    </Pressable>
                </AdminSection>

                <AdminSection
                    title="Phạm vi chức năng"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs font-medium text-text">
                            Gateway Security chỉ xử lý bảo vệ request
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                            Login history, session,
                            tài khoản và security event
                            ngoài Gateway được quản lý
                            tại Security Center.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
