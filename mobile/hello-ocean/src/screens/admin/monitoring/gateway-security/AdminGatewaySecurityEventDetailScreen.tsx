import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    ArrowUpRight,
    Ban,
    FileText,
    GitBranch,
    Radar,
    ShieldCheck,
} from "lucide-react-native";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminGatewaySecurityMetricCard from "../../../../components/admin/monitoring/gateway-security/AdminGatewaySecurityMetricCard";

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
        "AdminGatewaySecurityEventDetail"
    >;

type GatewaySecuritySeverity =
    | "INFO"
    | "WARNING"
    | "CRITICAL";

type GatewayEventStatus =
    | "BLOCKED"
    | "ALLOWED"
    | "OBSERVED";

type GatewayEventCategory =
    | "JWT"
    | "TOKEN_REPLAY"
    | "RATE_LIMIT"
    | "ATTACK_PATTERN"
    | "ACCESS"
    | "MALFORMED_REQUEST"
    | "LOGIN_FAILURE";

type AttackPattern =
    | "SQL_INJECTION"
    | "XSS"
    | "PATH_TRAVERSAL"
    | "NONE";

type JwtState =
    | "VALID"
    | "INVALID_SIGNATURE"
    | "EXPIRED"
    | "INVALID_ISSUER"
    | "INVALID_AUDIENCE"
    | "MISSING"
    | "NOT_APPLICABLE";

type RefreshTokenState =
    | "NORMAL"
    | "REUSED"
    | "REVOKED"
    | "REPLAY_SUSPECTED"
    | "NOT_APPLICABLE";

type TimelineItem = {
    id: string;

    time: string;

    title: string;

    description: string;

    state:
    | "NORMAL"
    | "WARNING"
    | "BLOCKED";
};

type GatewaySecurityEventDetail = {
    id: string;

    title: string;

    category:
    GatewayEventCategory;

    severity:
    GatewaySecuritySeverity;

    status:
    GatewayEventStatus;

    description: string;

    detectedAt: string;

    lastSeenAt: string;

    requestId: string;

    traceId?: string;

    method: string;

    route: string;

    statusCode: number;

    sourceIp: string;

    userAgent: string;

    deviceType: string;

    authId?: string;

    userId?: string;

    role?: string;

    jwtState:
    JwtState;

    issuer?: string;

    audience?: string;

    refreshTokenState:
    RefreshTokenState;

    refreshReuseCount?: number;

    attackPattern:
    AttackPattern;

    matchedPattern?: string;

    malformedReason?: string;

    requestCount: number;

    requestWindow: string;

    rateLimit?: number;

    blockedCount: number;

    failedLoginCount?: number;

    suspiciousScore: number;

    country?: string;

    province?: string;

    geoSource?: string;

    matchedRuleId?: string;

    matchedRuleName?: string;

    ruleReason?: string;

    ipBlocked: boolean;

    ipWhitelisted: boolean;

    timeline:
    TimelineItem[];

    recommendation: string;
};

const EVENT_DETAILS: Record<
    string,
    GatewaySecurityEventDetail
> = {
    "gateway-event-01": {
        id:
            "gateway-event-01",

        title:
            "JWT không hợp lệ",

        category:
            "JWT",

        severity:
            "WARNING",

        status:
            "BLOCKED",

        description:
            "Gateway từ chối request do chữ ký JWT không hợp lệ.",

        detectedAt:
            "2 phút trước",

        lastSeenAt:
            "2 phút trước",

        requestId:
            "req-gw-724819",

        traceId:
            "trace-auth-724819",

        method:
            "GET",

        route:
            "/api/bookings/103",

        statusCode:
            401,

        sourceIp:
            "172.20.10.21",

        userAgent:
            "Expo/54 React Native",

        deviceType:
            "Mobile",

        authId:
            "36",

        userId:
            "36",

        role:
            "USER",

        jwtState:
            "INVALID_SIGNATURE",

        issuer:
            "ocean-auth-service",

        audience:
            "ocean-api",

        refreshTokenState:
            "NOT_APPLICABLE",

        attackPattern:
            "NONE",

        requestCount:
            4,

        requestWindow:
            "5 phút",

        blockedCount:
            1,

        suspiciousScore:
            28,

        country:
            "Việt Nam",

        province:
            "Cần Thơ",

        geoSource:
            "GeoIP coarse",

        matchedRuleId:
            "rule-jwt-validation",

        matchedRuleName:
            "JWT Validation",

        ruleReason:
            "JWT signature validation failed.",

        ipBlocked:
            false,

        ipWhitelisted:
            false,

        timeline: [
            {
                id:
                    "jwt-timeline-01",

                time:
                    "19:42:10",

                title:
                    "Request received",

                description:
                    "API Gateway nhận request từ mobile client.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "jwt-timeline-02",

                time:
                    "19:42:10",

                title:
                    "JWT validation",

                description:
                    "Gateway kiểm tra signature, issuer và audience.",

                state:
                    "WARNING",
            },

            {
                id:
                    "jwt-timeline-03",

                time:
                    "19:42:10",

                title:
                    "Signature failed",

                description:
                    "JWT signature không vượt qua bước validation.",

                state:
                    "WARNING",
            },

            {
                id:
                    "jwt-timeline-04",

                time:
                    "19:42:10",

                title:
                    "Request blocked",

                description:
                    "Gateway trả HTTP 401 và không forward đến BOOKING-SERVICE.",

                state:
                    "BLOCKED",
            },
        ],

        recommendation:
            "Kiểm tra token source và AUTH-SERVICE logs. Nếu cùng IP tiếp tục gửi nhiều JWT lỗi trong thời gian ngắn, nâng mức theo dõi IP.",
    },

    "gateway-event-02": {
        id:
            "gateway-event-02",

        title:
            "Rate limit vượt ngưỡng",

        category:
            "RATE_LIMIT",

        severity:
            "CRITICAL",

        status:
            "BLOCKED",

        description:
            "IP gửi request đăng nhập vượt giới hạn được cấu hình tại Gateway.",

        detectedAt:
            "5 phút trước",

        lastSeenAt:
            "1 phút trước",

        requestId:
            "req-gw-829104",

        method:
            "POST",

        route:
            "/api/auth/login",

        statusCode:
            429,

        sourceIp:
            "172.20.10.42",

        userAgent:
            "Mozilla/5.0",

        deviceType:
            "Web",

        jwtState:
            "NOT_APPLICABLE",

        refreshTokenState:
            "NOT_APPLICABLE",

        attackPattern:
            "NONE",

        requestCount:
            842,

        requestWindow:
            "15 phút",

        rateLimit:
            600,

        blockedCount:
            242,

        failedLoginCount:
            118,

        suspiciousScore:
            88,

        country:
            "Việt Nam",

        province:
            "TP. Hồ Chí Minh",

        geoSource:
            "GeoIP coarse",

        matchedRuleId:
            "rule-login-rate-limit",

        matchedRuleName:
            "Login Rate Limit",

        ruleReason:
            "POST /api/auth/login vượt 600 request / 15 phút.",

        ipBlocked:
            true,

        ipWhitelisted:
            false,

        timeline: [
            {
                id:
                    "rate-timeline-01",

                time:
                    "19:20",

                title:
                    "Traffic tăng",

                description:
                    "Request rate của IP bắt đầu tăng nhanh.",

                state:
                    "WARNING",
            },

            {
                id:
                    "rate-timeline-02",

                time:
                    "19:26",

                title:
                    "Rate threshold reached",

                description:
                    "IP đạt ngưỡng cấu hình cho login route.",

                state:
                    "WARNING",
            },

            {
                id:
                    "rate-timeline-03",

                time:
                    "19:27",

                title:
                    "Requests blocked",

                description:
                    "Gateway bắt đầu trả HTTP 429.",

                state:
                    "BLOCKED",
            },

            {
                id:
                    "rate-timeline-04",

                time:
                    "Hiện tại",

                title:
                    "IP temporarily blocked",

                description:
                    "IP đang nằm trong blacklist có thời hạn.",

                state:
                    "BLOCKED",
            },
        ],

        recommendation:
            "Giữ block tạm thời và kiểm tra login failure theo IP/user/device. Không nên blacklist vĩnh viễn chỉ dựa trên một tín hiệu.",
    },

    "gateway-event-03": {
        id:
            "gateway-event-03",

        title:
            "Access denied",

        category:
            "ACCESS",

        severity:
            "INFO",

        status:
            "BLOCKED",

        description:
            "User đã xác thực nhưng role không đủ quyền truy cập endpoint quản trị.",

        detectedAt:
            "11 phút trước",

        lastSeenAt:
            "11 phút trước",

        requestId:
            "req-gw-601842",

        traceId:
            "trace-admin-601842",

        method:
            "GET",

        route:
            "/api/admin/users",

        statusCode:
            403,

        sourceIp:
            "172.20.10.18",

        userAgent:
            "Mozilla/5.0",

        deviceType:
            "Web",

        authId:
            "36",

        userId:
            "36",

        role:
            "USER",

        jwtState:
            "VALID",

        issuer:
            "ocean-auth-service",

        audience:
            "ocean-api",

        refreshTokenState:
            "NORMAL",

        attackPattern:
            "NONE",

        requestCount:
            1,

        requestWindow:
            "5 phút",

        blockedCount:
            1,

        suspiciousScore:
            18,

        country:
            "Việt Nam",

        province:
            "Cần Thơ",

        geoSource:
            "GeoIP coarse",

        matchedRuleId:
            "rule-admin-role",

        matchedRuleName:
            "Admin Route Authorization",

        ruleReason:
            "Role USER không được phép gọi /api/admin/**.",

        ipBlocked:
            false,

        ipWhitelisted:
            false,

        timeline: [
            {
                id:
                    "access-01",

                time:
                    "19:16:22",

                title:
                    "Request received",

                description:
                    "Gateway nhận request tới admin endpoint.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "access-02",

                time:
                    "19:16:22",

                title:
                    "JWT valid",

                description:
                    "JWT hợp lệ và xác định role USER.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "access-03",

                time:
                    "19:16:22",

                title:
                    "Authorization failed",

                description:
                    "Role không đáp ứng policy của admin route.",

                state:
                    "BLOCKED",
            },
        ],

        recommendation:
            "Không cần block IP nếu đây là sự kiện đơn lẻ. Tiếp tục theo dõi nếu user liên tục thử nhiều endpoint ngoài quyền.",
    },

    "gateway-event-04": {
        id:
            "gateway-event-04",

        title:
            "Request pattern bất thường",

        category:
            "ATTACK_PATTERN",

        severity:
            "WARNING",

        status:
            "BLOCKED",

        description:
            "Gateway phát hiện request chứa path traversal pattern.",

        detectedAt:
            "14 phút trước",

        lastSeenAt:
            "8 phút trước",

        requestId:
            "req-gw-438102",

        method:
            "GET",

        route:
            "/api/uploads/../../etc/passwd",

        statusCode:
            403,

        sourceIp:
            "172.20.10.77",

        userAgent:
            "curl/8.10.1",

        deviceType:
            "Unknown",

        jwtState:
            "MISSING",

        refreshTokenState:
            "NOT_APPLICABLE",

        attackPattern:
            "PATH_TRAVERSAL",

        matchedPattern:
            "../",

        requestCount:
            28,

        requestWindow:
            "10 phút",

        blockedCount:
            28,

        suspiciousScore:
            92,

        country:
            "Việt Nam",

        province:
            "Hà Nội",

        geoSource:
            "GeoIP coarse",

        matchedRuleId:
            "rule-path-traversal",

        matchedRuleName:
            "Path Traversal Detection",

        ruleReason:
            "Request path chứa traversal sequence.",

        ipBlocked:
            false,

        ipWhitelisted:
            false,

        timeline: [
            {
                id:
                    "attack-01",

                time:
                    "19:08",

                title:
                    "Suspicious request received",

                description:
                    "Gateway nhận URL có traversal sequence.",

                state:
                    "WARNING",
            },

            {
                id:
                    "attack-02",

                time:
                    "19:08",

                title:
                    "Pattern matched",

                description:
                    "Rule phát hiện chuỗi ../ trong path.",

                state:
                    "WARNING",
            },

            {
                id:
                    "attack-03",

                time:
                    "19:08",

                title:
                    "Request blocked",

                description:
                    "Request không được forward tới service phía sau.",

                state:
                    "BLOCKED",
            },

            {
                id:
                    "attack-04",

                time:
                    "19:14",

                title:
                    "Repeated behavior",

                description:
                    "IP tiếp tục gửi nhiều request có pattern tương tự.",

                state:
                    "WARNING",
            },
        ],

        recommendation:
            "Có thể block IP có thời hạn nếu hành vi tiếp tục. Kiểm tra Gateway logs và traffic history trước khi áp dụng blacklist dài hơn.",
    },

    "gateway-event-replay-01": {
        id:
            "gateway-event-replay-01",

        title:
            "Nghi ngờ refresh token replay",

        category:
            "TOKEN_REPLAY",

        severity:
            "CRITICAL",

        status:
            "BLOCKED",

        description:
            "Một refresh token đã được sử dụng lại sau khi token rotation hoàn tất.",

        detectedAt:
            "1 phút trước",

        lastSeenAt:
            "Vừa cập nhật",

        requestId:
            "req-gw-replay-2204",

        traceId:
            "trace-refresh-2204",

        method:
            "POST",

        route:
            "/api/auth/refresh",

        statusCode:
            401,

        sourceIp:
            "172.20.10.81",

        userAgent:
            "Expo/54 React Native",

        deviceType:
            "Mobile",

        authId:
            "42",

        userId:
            "42",

        role:
            "USER",

        jwtState:
            "EXPIRED",

        issuer:
            "ocean-auth-service",

        audience:
            "ocean-api",

        refreshTokenState:
            "REPLAY_SUSPECTED",

        refreshReuseCount:
            3,

        attackPattern:
            "NONE",

        requestCount:
            3,

        requestWindow:
            "2 phút",

        blockedCount:
            2,

        suspiciousScore:
            96,

        country:
            "Việt Nam",

        province:
            "Cần Thơ",

        geoSource:
            "GeoIP coarse",

        matchedRuleId:
            "rule-refresh-replay",

        matchedRuleName:
            "Refresh Token Replay Detection",

        ruleReason:
            "Refresh token cũ được tái sử dụng sau rotation.",

        ipBlocked:
            false,

        ipWhitelisted:
            false,

        timeline: [
            {
                id:
                    "replay-01",

                time:
                    "19:51:11",

                title:
                    "Refresh accepted",

                description:
                    "Refresh token được dùng và token mới được phát hành.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "replay-02",

                time:
                    "19:51:42",

                title:
                    "Old token reused",

                description:
                    "Refresh token cũ xuất hiện trở lại.",

                state:
                    "WARNING",
            },

            {
                id:
                    "replay-03",

                time:
                    "19:52:02",

                title:
                    "Replay suspected",

                description:
                    "Gateway/Auth phát hiện token reuse bất thường.",

                state:
                    "WARNING",
            },

            {
                id:
                    "replay-04",

                time:
                    "19:52:02",

                title:
                    "Refresh blocked",

                description:
                    "Request refresh bị từ chối.",

                state:
                    "BLOCKED",
            },
        ],

        recommendation:
            "Thu hồi refresh-token family liên quan và yêu cầu user xác thực lại. Không hiển thị hoặc lưu token raw trên giao diện Admin.",
    },
};

export default function AdminGatewaySecurityEventDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        eventId,
    } = route.params;

    const event =
        EVENT_DETAILS[
        eventId
        ];

    if (!event) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Gateway Security Event"
                    subtitle={eventId}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy security event.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const severityConfig =
        getSeverityConfig(
            event.severity,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Security Event"
                subtitle={event.title}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {event.title}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {event.category}
                                {" · "}
                                {event.status}
                            </Text>

                            <Text className="mt-3 text-[10px] leading-4 text-text-secondary">
                                {event.description}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${severityConfig.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${severityConfig.text}`}
                            >
                                {event.severity}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan"
                    description="Thông tin chính của security event"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminGatewaySecurityMetricCard
                                title="Risk score"
                                value={`${event.suspiciousScore}/100`}
                                note="Behavior score"
                                valueClassName={
                                    event.suspiciousScore >= 80
                                        ? "text-danger"
                                        : event.suspiciousScore >= 50
                                            ? "text-amber-700"
                                            : "text-text"
                                }
                            />

                            <AdminGatewaySecurityMetricCard
                                title="Requests"
                                value={String(
                                    event.requestCount,
                                )}
                                note={event.requestWindow}
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminGatewaySecurityMetricCard
                                title="Blocked"
                                value={String(
                                    event.blockedCount,
                                )}
                            />

                            <AdminGatewaySecurityMetricCard
                                title="HTTP"
                                value={String(
                                    event.statusCode,
                                )}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Request */}
                <AdminSection
                    title="Request Context"
                    description="Thông tin request tại Gateway"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Request ID"
                            value={event.requestId}
                        />

                        <InfoRow
                            label="Method"
                            value={event.method}
                        />

                        <InfoRow
                            label="Route"
                            value={event.route}
                        />

                        <InfoRow
                            label="Source IP"
                            value={event.sourceIp}
                        />

                        <InfoRow
                            label="User-Agent"
                            value={event.userAgent}
                        />

                        <InfoRow
                            label="Device"
                            value={event.deviceType}
                        />

                        <InfoRow
                            label="Detected"
                            value={event.detectedAt}
                        />

                        <InfoRow
                            label="Last seen"
                            value={event.lastSeenAt}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* JWT */}
                <AdminSection
                    title="Token & Authentication"
                    description="Kết quả kiểm tra token tại Gateway"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="JWT state"
                            value={formatEnum(
                                event.jwtState,
                            )}
                            warning={
                                event.jwtState !== "VALID" &&
                                event.jwtState !== "NOT_APPLICABLE"
                            }
                        />

                        {event.issuer && (
                            <InfoRow
                                label="Issuer"
                                value={event.issuer}
                            />
                        )}

                        {event.audience && (
                            <InfoRow
                                label="Audience"
                                value={event.audience}
                            />
                        )}

                        {event.authId && (
                            <InfoRow
                                label="Auth ID"
                                value={event.authId}
                            />
                        )}

                        {event.role && (
                            <InfoRow
                                label="Role"
                                value={event.role}
                            />
                        )}

                        <InfoRow
                            label="Refresh token"
                            value={formatEnum(
                                event.refreshTokenState,
                            )}
                            warning={
                                event.refreshTokenState === "REUSED" ||
                                event.refreshTokenState === "REVOKED" ||
                                event.refreshTokenState === "REPLAY_SUSPECTED"
                            }
                            showDivider={
                                event.refreshReuseCount === undefined
                            }
                        />

                        {event.refreshReuseCount !== undefined && (
                            <InfoRow
                                label="Reuse count"
                                value={String(
                                    event.refreshReuseCount,
                                )}
                                warning={
                                    event.refreshReuseCount > 1
                                }
                                showDivider={false}
                            />
                        )}
                    </View>

                    <View className="mt-2 rounded-lg border border-border bg-white p-3.5">
                        <Text className="text-[9px] leading-4 text-text-secondary">
                            Token raw, refresh token và secret không được hiển thị trên giao diện Admin.
                        </Text>
                    </View>
                </AdminSection>

                {/* Attack */}
                {(event.attackPattern !== "NONE" ||
                    event.malformedReason) && (
                        <AdminSection
                            title="Request Inspection"
                            description="Pattern bất thường được phát hiện"
                        >
                            <View className="overflow-hidden rounded-lg border border-border bg-white">
                                <InfoRow
                                    label="Attack pattern"
                                    value={formatEnum(
                                        event.attackPattern,
                                    )}
                                    warning={
                                        event.attackPattern !== "NONE"
                                    }
                                />

                                {event.matchedPattern && (
                                    <InfoRow
                                        label="Matched pattern"
                                        value={
                                            event.matchedPattern
                                        }
                                        warning
                                    />
                                )}

                                {event.malformedReason && (
                                    <InfoRow
                                        label="Malformed reason"
                                        value={
                                            event.malformedReason
                                        }
                                        warning
                                        showDivider={false}
                                    />
                                )}
                            </View>
                        </AdminSection>
                    )}

                {/* Rate behavior */}
                <AdminSection
                    title="Request Behavior"
                    description="Tần suất và hành vi liên quan"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        <InfoRow
                            label="Request count"
                            value={String(
                                event.requestCount,
                            )}
                        />

                        <InfoRow
                            label="Window"
                            value={
                                event.requestWindow
                            }
                        />

                        {event.rateLimit !== undefined && (
                            <InfoRow
                                label="Rate limit"
                                value={String(
                                    event.rateLimit,
                                )}
                            />
                        )}

                        <InfoRow
                            label="Blocked"
                            value={String(
                                event.blockedCount,
                            )}
                            warning={
                                event.blockedCount > 0
                            }
                        />

                        {event.failedLoginCount !== undefined && (
                            <InfoRow
                                label="Login failures"
                                value={String(
                                    event.failedLoginCount,
                                )}
                                warning={
                                    event.failedLoginCount > 10
                                }
                            />
                        )}

                        <InfoRow
                            label="Risk score"
                            value={`${event.suspiciousScore}/100`}
                            warning={
                                event.suspiciousScore >= 50
                            }
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Geo */}
                {(event.country ||
                    event.province) && (
                        <AdminSection
                            title="Vị trí tương đối"
                            description="Thông tin GeoIP ở mức khu vực, không lưu vị trí chính xác"
                        >
                            <View className="overflow-hidden rounded-lg border border-border bg-white">
                                {event.country && (
                                    <InfoRow
                                        label="Quốc gia"
                                        value={event.country}
                                    />
                                )}

                                {event.province && (
                                    <InfoRow
                                        label="Tỉnh / Thành"
                                        value={event.province}
                                    />
                                )}

                                <InfoRow
                                    label="Nguồn"
                                    value={
                                        event.geoSource ??
                                        "Không xác định"
                                    }
                                    showDivider={false}
                                />
                            </View>
                        </AdminSection>
                    )}

                {/* Rule */}
                {event.matchedRuleId && (
                    <AdminSection
                        title="Protection Rule"
                        description="Rule tạo hoặc đóng góp vào event"
                    >
                        <Pressable
                            onPress={() => {
                                navigation.navigate(
                                    "AdminGatewayProtectionRuleDetail",
                                    {
                                        ruleId:
                                            event.matchedRuleId!,
                                    },
                                );
                            }}
                            className="rounded-lg border border-border bg-white px-4 py-4 active:bg-cream"
                        >
                            <View className="flex-row items-center gap-3">
                                <View className="flex-1">
                                    <Text className="text-xs font-medium text-text">
                                        {
                                            event.matchedRuleName
                                        }
                                    </Text>

                                    <Text className="mt-1 text-[9px] text-text-secondary">
                                        {
                                            event.matchedRuleId
                                        }
                                    </Text>

                                    {event.ruleReason && (
                                        <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                                            {
                                                event.ruleReason
                                            }
                                        </Text>
                                    )}
                                </View>

                                <ArrowUpRight
                                    size={15}
                                    color="#64748B"
                                />
                            </View>
                        </Pressable>
                    </AdminSection>
                )}

                {/* Timeline */}
                <AdminSection
                    title="Timeline"
                    description="Trình tự xử lý security event"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {event.timeline.map(
                            (
                                item,
                                index,
                            ) => (
                                <TimelineRow
                                    key={item.id}
                                    item={item}
                                    showDivider={
                                        index !==
                                        event.timeline.length - 1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Recommendation */}
                <AdminSection
                    title="Khuyến nghị"
                >
                    <View
                        className={`rounded-lg border p-4 ${event.severity === "CRITICAL"
                            ? "border-red-200 bg-red-50"
                            : event.severity === "WARNING"
                                ? "border-amber-200 bg-amber-50"
                                : "border-border bg-white"
                            }`}
                    >
                        <Text
                            className={`text-[10px] leading-5 ${event.severity === "CRITICAL"
                                ? "text-red-800"
                                : event.severity === "WARNING"
                                    ? "text-amber-800"
                                    : "text-text-secondary"
                                }`}
                        >
                            {event.recommendation}
                        </Text>
                    </View>
                </AdminSection>

                {/* IP action */}
                <AdminSection
                    title="IP Policy"
                    description="Blacklist và whitelist có kiểm soát"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <InfoRowCompact
                            label="IP"
                            value={event.sourceIp}
                        />

                        <InfoRowCompact
                            label="Blacklist"
                            value={
                                event.ipBlocked
                                    ? "Đang bị chặn"
                                    : "Không"
                            }
                            warning={event.ipBlocked}
                        />

                        <InfoRowCompact
                            label="Whitelist"
                            value={
                                event.ipWhitelisted
                                    ? "Có"
                                    : "Không"
                            }
                        />

                        <View className="mt-4 gap-2">
                            {!event.ipBlocked && (
                                <Pressable
                                    onPress={() => {
                                        confirmBlockIp(
                                            event.sourceIp,
                                        );
                                    }}
                                    className="flex-row items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-3 active:bg-red-100"
                                >
                                    <Ban
                                        size={15}
                                        color="#DC2626"
                                    />

                                    <Text className="text-xs font-medium text-danger">
                                        Chặn IP có thời hạn
                                    </Text>
                                </Pressable>
                            )}

                            {!event.ipWhitelisted &&
                                !event.ipBlocked && (
                                    <Pressable
                                        onPress={() => {
                                            confirmWhitelistIp(
                                                event.sourceIp,
                                            );
                                        }}
                                        className="flex-row items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 py-3 active:bg-cream"
                                    >
                                        <ShieldCheck
                                            size={15}
                                            color="#2F416D"
                                        />

                                        <Text className="text-xs font-medium text-text">
                                            Thêm whitelist
                                        </Text>
                                    </Pressable>
                                )}
                        </View>

                        <Text className="mt-3 text-[9px] leading-4 text-text-secondary">
                            Production chỉ cho phép blacklist/whitelist theo policy đã thiết kế. Không chỉnh sửa filter code hoặc secret trực tiếp.
                        </Text>
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Điều tra liên quan"
                    description="Mở dữ liệu liên quan đến event"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {event.traceId && (
                            <ActionRow
                                icon={Radar}
                                title="Distributed Trace"
                                description={event.traceId}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                event.traceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <ActionRow
                            icon={GitBranch}
                            title="API Traffic Analytics"
                            description={`${event.method} ${event.route}`}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminApiTrafficAnalytics",
                                );
                            }}
                        />

                        <ActionRow
                            icon={FileText}
                            title="Gateway Logs"
                            description={event.requestId}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            "API-GATEWAY",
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
                className={`max-w-[65%] text-right text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function InfoRowCompact({
    label,
    value,
    warning = false,
}: {
    label: string;

    value: string;

    warning?: boolean;
}) {
    return (
        <View className="mb-2 flex-row items-center justify-between gap-4">
            <Text className="text-[10px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`text-[10px] font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}

function TimelineRow({
    item,
    showDivider,
}: {
    item: TimelineItem;

    showDivider: boolean;
}) {
    const config =
        getTimelineConfig(
            item.state,
        );

    return (
        <View
            className={`flex-row gap-3 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="w-[66px]">
                <Text className="text-[9px] text-text-secondary">
                    {item.time}
                </Text>
            </View>

            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <View
                        className={`h-2 w-2 rounded-full ${config.dot}`}
                    />

                    <Text className="text-xs font-medium text-text">
                        {item.title}
                    </Text>
                </View>

                <Text className="mt-1.5 text-[9px] leading-4 text-text-secondary">
                    {item.description}
                </Text>
            </View>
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
    icon: LucideIcon;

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

function getSeverityConfig(
    severity:
        GatewaySecuritySeverity,
) {
    if (
        severity === "CRITICAL"
    ) {
        return {
            container:
                "bg-red-50",

            text:
                "text-danger",
        };
    }

    if (
        severity === "WARNING"
    ) {
        return {
            container:
                "bg-amber-50",

            text:
                "text-amber-700",
        };
    }

    return {
        container:
            "bg-sky",

        text:
            "text-[#587C8D]",
    };
}

function getTimelineConfig(
    state:
        TimelineItem["state"],
) {
    if (
        state === "BLOCKED"
    ) {
        return {
            dot:
                "bg-danger",
        };
    }

    if (
        state === "WARNING"
    ) {
        return {
            dot:
                "bg-amber-500",
        };
    }

    return {
        dot:
            "bg-success",
    };
}

function formatEnum(
    value: string,
) {
    return value
        .replaceAll(
            "_",
            " ",
        )
        .toLowerCase()
        .replace(
            /\b\w/g,
            (
                char,
            ) =>
                char.toUpperCase(),
        );
}

function confirmBlockIp(
    ip: string,
) {
    Alert.alert(
        "Chặn IP",
        `Chặn ${ip} trong 1 giờ?\n\nKhi tích hợp API thật, Admin cần nhập lý do và thời hạn chặn sẽ được ghi vào audit log.`,
        [
            {
                text:
                    "Hủy",

                style:
                    "cancel",
            },

            {
                text:
                    "Chặn 1 giờ",

                style:
                    "destructive",

                onPress:
                    () => {
                        // TODO:
                        // POST /api/admin/gateway/security/ip-rules
                        //
                        // {
                        //   ip,
                        //   type: "BLACKLIST",
                        //   durationMinutes: 60,
                        //   reason
                        // }

                        console.log(
                            "BLOCK IP:",
                            ip,
                        );
                    },
            },
        ],
    );
}

function confirmWhitelistIp(
    ip: string,
) {
    Alert.alert(
        "Thêm whitelist",
        `Thêm ${ip} vào whitelist?\n\nKhi tích hợp API thật cần nhập lý do và ghi audit log.`,
        [
            {
                text:
                    "Hủy",

                style:
                    "cancel",
            },

            {
                text:
                    "Thêm",

                onPress:
                    () => {
                        // TODO:
                        // POST /api/admin/gateway/security/ip-rules
                        //
                        // {
                        //   ip,
                        //   type: "WHITELIST",
                        //   reason
                        // }

                        console.log(
                            "WHITELIST IP:",
                            ip,
                        );
                    },
            },
        ],
    );
}
