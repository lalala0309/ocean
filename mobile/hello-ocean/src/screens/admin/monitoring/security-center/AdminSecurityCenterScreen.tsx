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

import {
    AlertTriangle,
    KeyRound,
    ShieldAlert,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminSecurityMetricCard from "../../../../components/admin/monitoring/security-center/AdminSecurityMetricCard";

import AdminSecurityFilterBar, {
    type SecurityFilter,
} from "../../../../components/admin/monitoring/security-center/AdminSecurityFilterBar";

import AdminSecurityEventItem, {
    type AdminSecurityEventData,
} from "../../../../components/admin/monitoring/security-center/AdminSecurityEventItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const SECURITY_EVENTS: AdminSecurityEventData[] = [
    {
        id:
            "security-event-01",

        type:
            "BRUTE_FORCE",

        title:
            "Nghi ngờ brute-force đăng nhập",

        description:
            "Tài khoản nhận nhiều lần đăng nhập thất bại từ cùng một IP trong thời gian ngắn.",

        severity:
            "CRITICAL",

        user:
            "user_36",

        ip:
            "172.20.10.42",

        occurredAt:
            "2 phút trước",
    },

    {
        id:
            "security-event-02",

        type:
            "MULTIPLE_LOGIN",

        title:
            "Đăng nhập đồng thời bất thường",

        description:
            "Tài khoản xuất hiện trên nhiều thiết bị và nhiều IP trong cùng một khoảng thời gian.",

        severity:
            "WARNING",

        user:
            "user_42",

        ip:
            "172.20.10.81",

        occurredAt:
            "5 phút trước",
    },

    {
        id:
            "security-event-03",

        type:
            "TOKEN_REPLAY",

        title:
            "Nghi ngờ token replay",

        description:
            "Refresh token cũ được sử dụng lại sau khi hệ thống đã thực hiện token rotation.",

        severity:
            "CRITICAL",

        user:
            "user_42",

        ip:
            "172.20.10.81",

        occurredAt:
            "8 phút trước",
    },

    {
        id:
            "security-event-04",

        type:
            "IP_SWITCH",

        title:
            "Thay đổi IP nhanh",

        description:
            "Cùng một session xuất hiện từ nhiều IP khác nhau trong khoảng thời gian ngắn.",

        severity:
            "WARNING",

        user:
            "user_15",

        ip:
            "172.20.10.77",

        occurredAt:
            "12 phút trước",
    },

    {
        id:
            "security-event-05",

        type:
            "ATTACK_PATTERN",

        title:
            "Request có dấu hiệu SQL Injection",

        description:
            "Application log ghi nhận tham số request chứa chuỗi nghi ngờ SQL Injection.",

        severity:
            "CRITICAL",

        ip:
            "172.20.10.93",

        occurredAt:
            "18 phút trước",
    },

    {
        id:
            "security-event-06",

        type:
            "SUSPICIOUS_AGENT",

        title:
            "User-Agent bất thường",

        description:
            "Request được gửi từ công cụ tự động thay vì trình duyệt hoặc ứng dụng Ocean thông thường.",

        severity:
            "INFO",

        ip:
            "172.20.10.64",

        occurredAt:
            "25 phút trước",
    },

    {
        id:
            "security-event-07",

        type:
            "REVOKED_TOKEN",

        title:
            "Token đã thu hồi vẫn được sử dụng",

        description:
            "Request sử dụng token đã bị revoke trước đó và bị từ chối tại lớp xác thực.",

        severity:
            "WARNING",

        user:
            "user_28",

        ip:
            "172.20.10.55",

        occurredAt:
            "31 phút trước",
    },

    {
        id:
            "security-event-08",

        type:
            "LOGIN_FAILURE",

        title:
            "Đăng nhập thất bại",

        description:
            "Thông tin xác thực không hợp lệ. Sự kiện đang được theo dõi để phát hiện hành vi lặp lại.",

        severity:
            "INFO",

        user:
            "user_57",

        ip:
            "172.20.10.31",

        occurredAt:
            "36 phút trước",
    },
];

export default function AdminSecurityCenterScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        filter,
        setFilter,
    ] =
        useState<SecurityFilter>(
            "ALL",
        );

    const filteredEvents =
        useMemo(
            () =>
                SECURITY_EVENTS.filter(
                    (event) => {
                        if (
                            filter ===
                            "ALL"
                        ) {
                            return true;
                        }

                        if (
                            filter ===
                            "AUTH"
                        ) {
                            return (
                                event.type ===
                                "LOGIN_FAILURE" ||
                                event.type ===
                                "BRUTE_FORCE" ||
                                event.type ===
                                "MULTIPLE_LOGIN" ||
                                event.type ===
                                "IP_SWITCH"
                            );
                        }

                        if (
                            filter ===
                            "SESSION"
                        ) {
                            return (
                                event.type ===
                                "MULTIPLE_LOGIN" ||
                                event.type ===
                                "IP_SWITCH"
                            );
                        }

                        if (
                            filter ===
                            "TOKEN"
                        ) {
                            return (
                                event.type ===
                                "TOKEN_REPLAY" ||
                                event.type ===
                                "REVOKED_TOKEN"
                            );
                        }

                        return (
                            event.type ===
                            "ATTACK_PATTERN" ||
                            event.type ===
                            "SUSPICIOUS_AGENT"
                        );
                    },
                ),
            [
                filter,
            ],
        );

    const criticalCount =
        SECURITY_EVENTS.filter(
            (event) =>
                event.severity ===
                "CRITICAL",
        ).length;

    const warningCount =
        SECURITY_EVENTS.filter(
            (event) =>
                event.severity ===
                "WARNING",
        ).length;

    const accountRiskCount =
        SECURITY_EVENTS.filter(
            (event) =>
                event.user !==
                undefined,
        ).length;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Security Center"
                subtitle="Giám sát và điều tra sự kiện bảo mật"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Giới thiệu */}
                <View className="mb-6">
                    <Text className="text-xl font-semibold text-text">
                        Trung tâm bảo mật
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Tổng hợp sự kiện từ
                        Auth Service, session,
                        Gateway và application
                        log để phát hiện hành vi
                        bất thường.
                    </Text>
                </View>

                {/* Tổng quan */}
                <AdminSection
                    title="Tổng quan"
                    description="Security signals trong 24 giờ"
                >
                    <View className="gap-2">
                        <View className="flex-row gap-2">
                            <AdminSecurityMetricCard
                                title="Nghiêm trọng"
                                value={String(
                                    criticalCount,
                                )}
                                note="Cần ưu tiên kiểm tra"
                                icon={
                                    ShieldAlert
                                }
                                valueClassName="text-danger"
                            />

                            <AdminSecurityMetricCard
                                title="Cảnh báo"
                                value={String(
                                    warningCount,
                                )}
                                note="Đang theo dõi"
                                valueClassName="text-amber-700"
                            />
                        </View>

                        <View className="flex-row gap-2">
                            <AdminSecurityMetricCard
                                title="Tài khoản liên quan"
                                value={String(
                                    accountRiskCount,
                                )}
                                note="Có security signal"
                                icon={
                                    KeyRound
                                }
                            />

                            <AdminSecurityMetricCard
                                title="Incident mở"
                                value="2"
                                note="Đang điều tra"
                                icon={
                                    AlertTriangle
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Trạng thái phát hiện */}
                <AdminSection
                    title="Detection Status"
                    description="Rule-based detection đang hoạt động"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-center justify-between">
                            <View className="flex-1">
                                <Text className="text-sm font-medium text-text">
                                    Security rules
                                </Text>

                                <Text className="mt-1 text-[11px] leading-5 text-text-secondary">
                                    Theo dõi login
                                    failure, session,
                                    token và request
                                    pattern bất thường.
                                </Text>
                            </View>

                            <View className="ml-3 flex-row items-center gap-2">
                                <View className="h-2.5 w-2.5 rounded-full bg-success" />

                                <Text className="text-xs font-medium text-success">
                                    Active
                                </Text>
                            </View>
                        </View>

                        <View className="mt-4 border-t border-border pt-4">
                            <Text className="text-[10px] leading-4 text-text-secondary">
                                Ocean sử dụng rule,
                                rate và threshold để
                                correlation sự kiện.
                                Không lưu token raw,
                                secret hoặc dữ liệu
                                xác thực nhạy cảm trên
                                giao diện Admin.
                            </Text>
                        </View>
                    </View>
                </AdminSection>

                {/* Filter */}
                <AdminSection
                    title="Bộ lọc"
                    description="Lọc theo nhóm security signal"
                >
                    <AdminSecurityFilterBar
                        value={
                            filter
                        }
                        onChange={
                            setFilter
                        }
                    />
                </AdminSection>

                {/* Event list */}
                <AdminSection
                    title="Security Events"
                    description={`${filteredEvents.length} sự kiện phù hợp`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filteredEvents.map(
                            (
                                event,
                                index,
                            ) => (
                                <AdminSecurityEventItem
                                    key={
                                        event.id
                                    }
                                    item={
                                        event
                                    }
                                    showDivider={
                                        index !==
                                        filteredEvents.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminSecurityEventDetail",
                                            {
                                                eventId:
                                                    event.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Correlation */}
                <AdminSection
                    title="Correlation"
                    description="Nhóm tín hiệu được dùng khi điều tra"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <CorrelationRow
                            title="User"
                            description="Liên kết login failure, session và token theo tài khoản."
                        />

                        <CorrelationRow
                            title="IP"
                            description="Theo dõi thay đổi IP, brute-force và request bất thường."
                        />

                        <CorrelationRow
                            title="Session"
                            description="Phát hiện đăng nhập đồng thời hoặc session có hành vi khác thường."
                        />

                        <CorrelationRow
                            title="Trace ID"
                            description="Liên kết security event với request xuyên các microservice."
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Audit */}
                <AdminSection
                    title="Audit & Response"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Mọi thao tác xử lý phải
                            được ghi nhận
                        </Text>

                        <Text className="mt-2 text-[11px] leading-5 text-text-secondary">
                            Khóa session, khóa tài
                            khoản, block IP và mở
                            incident phải lưu Admin
                            thực hiện, thời gian, lý
                            do và security event liên
                            quan vào Audit Log.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function CorrelationRow({
    title,
    description,
    showDivider = true,
}: {
    title: string;

    description: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-sm font-medium text-text">
                {title}
            </Text>

            <Text className="mt-1 text-[11px] leading-5 text-text-secondary">
                {description}
            </Text>
        </View>
    );
}
