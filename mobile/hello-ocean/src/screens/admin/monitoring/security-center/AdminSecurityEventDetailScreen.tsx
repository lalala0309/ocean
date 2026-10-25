import type { RouteProp } from "@react-navigation/native";
import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import {
    AlertTriangle,
    ArrowUpRight,
    FileText,
    Radar,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminSecurityRiskBadge, {
    type SecuritySeverity,
} from "../../../../components/admin/monitoring/security-center/AdminSecurityRiskBadge";

import AdminSecurityInfoRow from "../../../../components/admin/monitoring/security-center/AdminSecurityInfoRow";

import AdminSecurityTimelineItem, {
    type SecurityTimelineData,
} from "../../../../components/admin/monitoring/security-center/AdminSecurityTimelineItem";

import AdminSecurityActionPanel from "../../../../components/admin/monitoring/security-center/AdminSecurityActionPanel";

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
        "AdminSecurityEventDetail"
    >;

type SecurityEventCategory =
    | "AUTH"
    | "SESSION"
    | "TOKEN"
    | "ATTACK"
    | "CLIENT";

type SecurityEventStatus =
    | "OPEN"
    | "MONITORING"
    | "RESOLVED";

type SecurityEventDetail = {
    id: string;

    title: string;

    category:
    SecurityEventCategory;

    severity:
    SecuritySeverity;

    status:
    SecurityEventStatus;

    description: string;

    detectedAt: string;

    lastSeenAt: string;

    source:
    string;

    ruleName:
    string;

    ruleReason:
    string;

    userId?: string;

    authId?: string;

    emailMasked?: string;

    role?: string;

    ip?: string;

    previousIp?: string;

    userAgent?: string;

    device?: string;

    sessionId?: string;

    sessionState?: string;

    traceId?: string;

    requestId?: string;

    route?: string;

    method?: string;

    tokenState?: string;

    tokenReuseCount?: number;

    failedLoginCount?: number;

    requestCount?: number;

    attackPattern?: string;

    matchedPattern?: string;

    riskScore:
    number;

    incidentOpened:
    boolean;

    timeline:
    SecurityTimelineData[];

    recommendation:
    string;
};

const SECURITY_EVENT_DETAILS: Record<
    string,
    SecurityEventDetail
> = {
    "security-event-01": {
        id:
            "security-event-01",

        title:
            "Nghi ngờ brute-force đăng nhập",

        category:
            "AUTH",

        severity:
            "CRITICAL",

        status:
            "OPEN",

        description:
            "Tài khoản nhận nhiều lần đăng nhập thất bại từ cùng một IP trong thời gian ngắn.",

        detectedAt:
            "2 phút trước",

        lastSeenAt:
            "Vừa cập nhật",

        source:
            "AUTH-SERVICE",

        ruleName:
            "Repeated Login Failure",

        ruleReason:
            "Vượt ngưỡng login failure trong cửa sổ 10 phút.",

        userId:
            "36",

        authId:
            "36",

        emailMasked:
            "ng***@gmail.com",

        role:
            "USER",

        ip:
            "172.20.10.42",

        userAgent:
            "Mozilla/5.0",

        device:
            "Web",

        sessionState:
            "Không tạo session",

        failedLoginCount:
            18,

        requestCount:
            21,

        riskScore:
            91,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "login-01",

                time:
                    "19:40",

                title:
                    "Login failure tăng",

                description:
                    "Nhiều request đăng nhập thất bại xuất hiện từ cùng IP.",

                state:
                    "WARNING",
            },

            {
                id:
                    "login-02",

                time:
                    "19:44",

                title:
                    "Đạt ngưỡng cảnh báo",

                description:
                    "Rule phát hiện số lần thất bại vượt threshold.",

                state:
                    "WARNING",
            },

            {
                id:
                    "login-03",

                time:
                    "19:46",

                title:
                    "Brute-force suspected",

                description:
                    "Security Center nâng mức sự kiện lên nghiêm trọng.",

                state:
                    "CRITICAL",
            },
        ],

        recommendation:
            "Kiểm tra lịch sử đăng nhập, thiết bị và IP liên quan. Nếu hành vi tiếp tục, có thể khóa tài khoản tạm thời hoặc block IP có thời hạn.",
    },

    "security-event-02": {
        id:
            "security-event-02",

        title:
            "Đăng nhập đồng thời bất thường",

        category:
            "SESSION",

        severity:
            "WARNING",

        status:
            "MONITORING",

        description:
            "Tài khoản xuất hiện trên nhiều thiết bị và nhiều IP trong cùng một khoảng thời gian.",

        detectedAt:
            "5 phút trước",

        lastSeenAt:
            "2 phút trước",

        source:
            "AUTH-SERVICE / SESSION",

        ruleName:
            "Concurrent Session Anomaly",

        ruleReason:
            "Nhiều session hoạt động từ vị trí mạng khác nhau.",

        userId:
            "42",

        authId:
            "42",

        emailMasked:
            "du***@gmail.com",

        role:
            "USER",

        ip:
            "172.20.10.81",

        previousIp:
            "172.20.10.18",

        userAgent:
            "Expo/54 React Native",

        device:
            "Mobile",

        sessionId:
            "session-42-mobile",

        sessionState:
            "ACTIVE",

        requestCount:
            38,

        riskScore:
            66,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "multi-01",

                time:
                    "19:31",

                title:
                    "Session mới",

                description:
                    "Tài khoản đăng nhập từ thiết bị mobile.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "multi-02",

                time:
                    "19:33",

                title:
                    "IP thay đổi",

                description:
                    "Session hoạt động từ IP khác trong thời gian ngắn.",

                state:
                    "WARNING",
            },

            {
                id:
                    "multi-03",

                time:
                    "19:35",

                title:
                    "Multiple login detected",

                description:
                    "Rule đánh dấu hành vi đăng nhập đồng thời cần theo dõi.",

                state:
                    "WARNING",
            },
        ],

        recommendation:
            "Đối chiếu thiết bị và thời điểm đăng nhập. Không khóa tài khoản nếu chỉ có một tín hiệu đơn lẻ.",
    },

    "security-event-03": {
        id:
            "security-event-03",

        title:
            "Nghi ngờ token replay",

        category:
            "TOKEN",

        severity:
            "CRITICAL",

        status:
            "OPEN",

        description:
            "Refresh token cũ được tái sử dụng sau khi token rotation đã hoàn tất.",

        detectedAt:
            "8 phút trước",

        lastSeenAt:
            "4 phút trước",

        source:
            "AUTH-SERVICE / GATEWAY",

        ruleName:
            "Refresh Token Replay Detection",

        ruleReason:
            "Token cũ xuất hiện lại sau rotation.",

        userId:
            "42",

        authId:
            "42",

        emailMasked:
            "du***@gmail.com",

        role:
            "USER",

        ip:
            "172.20.10.81",

        userAgent:
            "Expo/54 React Native",

        device:
            "Mobile",

        sessionId:
            "session-42-mobile",

        sessionState:
            "REVOKE_RECOMMENDED",

        traceId:
            "trace-refresh-2204",

        requestId:
            "req-refresh-2204",

        route:
            "/api/auth/refresh",

        method:
            "POST",

        tokenState:
            "REPLAY_SUSPECTED",

        tokenReuseCount:
            3,

        requestCount:
            3,

        riskScore:
            96,

        incidentOpened:
            true,

        timeline: [
            {
                id:
                    "token-01",

                time:
                    "19:22",

                title:
                    "Refresh thành công",

                description:
                    "Hệ thống cấp token mới và rotate refresh token.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "token-02",

                time:
                    "19:23",

                title:
                    "Token cũ tái xuất hiện",

                description:
                    "Refresh token trước rotation được sử dụng lại.",

                state:
                    "WARNING",
            },

            {
                id:
                    "token-03",

                time:
                    "19:24",

                title:
                    "Replay suspected",

                description:
                    "Request bị từ chối và security event được tạo.",

                state:
                    "CRITICAL",
            },

            {
                id:
                    "token-04",

                time:
                    "19:25",

                title:
                    "Incident opened",

                description:
                    "Sự kiện đã được đưa vào luồng điều tra.",

                state:
                    "ACTION",
            },
        ],

        recommendation:
            "Thu hồi session và refresh-token family liên quan, sau đó yêu cầu người dùng đăng nhập lại. Không hiển thị token raw trên giao diện Admin.",
    },

    "security-event-04": {
        id:
            "security-event-04",

        title:
            "Thay đổi IP nhanh",

        category:
            "SESSION",

        severity:
            "WARNING",

        status:
            "MONITORING",

        description:
            "Cùng một session xuất hiện từ nhiều IP khác nhau trong khoảng thời gian ngắn.",

        detectedAt:
            "12 phút trước",

        lastSeenAt:
            "6 phút trước",

        source:
            "SESSION / GATEWAY",

        ruleName:
            "Rapid IP Change",

        ruleReason:
            "Session thay đổi IP vượt ngưỡng cho phép.",

        userId:
            "15",

        authId:
            "15",

        emailMasked:
            "th***@gmail.com",

        role:
            "SERVICE_PROVIDER_INDIVIDUAL",

        ip:
            "172.20.10.77",

        previousIp:
            "172.20.10.12",

        userAgent:
            "Expo/54 React Native",

        device:
            "Mobile",

        sessionId:
            "session-provider-15",

        sessionState:
            "ACTIVE",

        requestCount:
            24,

        riskScore:
            61,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "ip-01",

                time:
                    "19:10",

                title:
                    "Session active",

                description:
                    "Session đang hoạt động bình thường.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "ip-02",

                time:
                    "19:12",

                title:
                    "IP changed",

                description:
                    "Gateway ghi nhận IP mới cho cùng session.",

                state:
                    "WARNING",
            },

            {
                id:
                    "ip-03",

                time:
                    "19:13",

                title:
                    "Rule matched",

                description:
                    "Hệ thống tạo security event để tiếp tục theo dõi.",

                state:
                    "WARNING",
            },
        ],

        recommendation:
            "Kiểm tra thiết bị và mạng của người dùng. IP thay đổi có thể do chuyển Wi-Fi/4G nên không nên tự động khóa tài khoản.",
    },

    "security-event-05": {
        id:
            "security-event-05",

        title:
            "Request có dấu hiệu SQL Injection",

        category:
            "ATTACK",

        severity:
            "CRITICAL",

        status:
            "OPEN",

        description:
            "Application log ghi nhận tham số request chứa chuỗi nghi ngờ SQL Injection.",

        detectedAt:
            "18 phút trước",

        lastSeenAt:
            "15 phút trước",

        source:
            "API-GATEWAY / APPLICATION LOG",

        ruleName:
            "SQL Injection Pattern",

        ruleReason:
            "Request parameter khớp attack pattern đã cấu hình.",

        ip:
            "172.20.10.93",

        userAgent:
            "curl/8.10.1",

        device:
            "Automated client",

        traceId:
            "trace-attack-9301",

        requestId:
            "req-attack-9301",

        route:
            "/api/search",

        method:
            "GET",

        attackPattern:
            "SQL_INJECTION",

        matchedPattern:
            "' OR 1=1 --",

        requestCount:
            12,

        riskScore:
            94,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "attack-01",

                time:
                    "18:58",

                title:
                    "Suspicious request",

                description:
                    "Gateway nhận request có tham số bất thường.",

                state:
                    "WARNING",
            },

            {
                id:
                    "attack-02",

                time:
                    "18:58",

                title:
                    "Pattern matched",

                description:
                    "Rule phát hiện chuỗi tương tự SQL Injection.",

                state:
                    "CRITICAL",
            },

            {
                id:
                    "attack-03",

                time:
                    "18:58",

                title:
                    "Request blocked",

                description:
                    "Request không được xử lý tiếp bởi service phía sau.",

                state:
                    "ACTION",
            },
        ],

        recommendation:
            "Kiểm tra Gateway log, application log và trace liên quan. Có thể block IP có thời hạn nếu hành vi lặp lại.",
    },

    "security-event-06": {
        id:
            "security-event-06",

        title:
            "User-Agent bất thường",

        category:
            "CLIENT",

        severity:
            "INFO",

        status:
            "MONITORING",

        description:
            "Request được gửi từ công cụ tự động thay vì trình duyệt hoặc ứng dụng Ocean thông thường.",

        detectedAt:
            "25 phút trước",

        lastSeenAt:
            "21 phút trước",

        source:
            "API-GATEWAY",

        ruleName:
            "Suspicious User-Agent",

        ruleReason:
            "User-Agent không thuộc nhóm client thông thường.",

        ip:
            "172.20.10.64",

        userAgent:
            "python-requests/2.32",

        device:
            "Automated client",

        requestCount:
            34,

        riskScore:
            34,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "agent-01",

                time:
                    "18:50",

                title:
                    "Unknown client detected",

                description:
                    "Gateway ghi nhận User-Agent thuộc công cụ tự động.",

                state:
                    "WARNING",
            },

            {
                id:
                    "agent-02",

                time:
                    "18:53",

                title:
                    "Traffic remained normal",

                description:
                    "Tần suất request chưa vượt các rule bảo vệ hiện tại.",

                state:
                    "NORMAL",
            },
        ],

        recommendation:
            "Tiếp tục theo dõi. User-Agent lạ không đủ để kết luận hành vi tấn công nếu không có tín hiệu bổ sung.",
    },

    "security-event-07": {
        id:
            "security-event-07",

        title:
            "Token đã thu hồi vẫn được sử dụng",

        category:
            "TOKEN",

        severity:
            "WARNING",

        status:
            "OPEN",

        description:
            "Request sử dụng token đã bị revoke trước đó và bị từ chối tại lớp xác thực.",

        detectedAt:
            "31 phút trước",

        lastSeenAt:
            "28 phút trước",

        source:
            "AUTH-SERVICE / GATEWAY",

        ruleName:
            "Revoked Token Usage",

        ruleReason:
            "Token identifier tồn tại trong danh sách revoke.",

        userId:
            "28",

        authId:
            "28",

        emailMasked:
            "kh***@gmail.com",

        role:
            "USER",

        ip:
            "172.20.10.55",

        sessionId:
            "session-28-old",

        sessionState:
            "REVOKED",

        route:
            "/api/bookings",

        method:
            "GET",

        tokenState:
            "REVOKED",

        requestCount:
            4,

        riskScore:
            73,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "revoke-01",

                time:
                    "18:40",

                title:
                    "Session revoked",

                description:
                    "Session cũ đã bị thu hồi.",

                state:
                    "ACTION",
            },

            {
                id:
                    "revoke-02",

                time:
                    "18:43",

                title:
                    "Revoked token reused",

                description:
                    "Token thuộc session đã revoke tiếp tục được sử dụng.",

                state:
                    "WARNING",
            },

            {
                id:
                    "revoke-03",

                time:
                    "18:43",

                title:
                    "Request rejected",

                description:
                    "Request bị từ chối tại lớp xác thực.",

                state:
                    "ACTION",
            },
        ],

        recommendation:
            "Theo dõi xem hành vi có tiếp tục hay không. Nếu tái diễn nhiều lần, xem xét khóa các session còn lại của tài khoản.",
    },

    "security-event-08": {
        id:
            "security-event-08",

        title:
            "Đăng nhập thất bại",

        category:
            "AUTH",

        severity:
            "INFO",

        status:
            "MONITORING",

        description:
            "Thông tin xác thực không hợp lệ. Sự kiện đang được theo dõi để phát hiện hành vi lặp lại.",

        detectedAt:
            "36 phút trước",

        lastSeenAt:
            "36 phút trước",

        source:
            "AUTH-SERVICE",

        ruleName:
            "Login Failure Baseline",

        ruleReason:
            "Một login failure đơn lẻ được lưu làm tín hiệu nền.",

        userId:
            "57",

        authId:
            "57",

        emailMasked:
            "an***@gmail.com",

        role:
            "USER",

        ip:
            "172.20.10.31",

        userAgent:
            "Expo/54 React Native",

        device:
            "Mobile",

        failedLoginCount:
            1,

        requestCount:
            1,

        riskScore:
            12,

        incidentOpened:
            false,

        timeline: [
            {
                id:
                    "failure-01",

                time:
                    "18:32",

                title:
                    "Login failed",

                description:
                    "Credentials không hợp lệ.",

                state:
                    "WARNING",
            },

            {
                id:
                    "failure-02",

                time:
                    "18:32",

                title:
                    "No escalation",

                description:
                    "Số lần thất bại chưa vượt threshold cảnh báo.",

                state:
                    "NORMAL",
            },
        ],

        recommendation:
            "Không cần hành động nếu đây là sự kiện đơn lẻ. Tiếp tục correlation theo user và IP.",
    },
};

export default function AdminSecurityEventDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        eventId,
    } = route.params;

    const event =
        SECURITY_EVENT_DETAILS[
        eventId
        ];

    if (!event) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Security Event"
                    subtitle={eventId}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy security event.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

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
                <View className="mb-5 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {
                                    event.title
                                }
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {
                                    event.category
                                }
                                {" · "}
                                {
                                    event.status
                                }
                            </Text>
                        </View>

                        <AdminSecurityRiskBadge
                            severity={
                                event.severity
                            }
                        />
                    </View>

                    <Text className="mt-3 text-[11px] leading-5 text-text-secondary">
                        {
                            event.description
                        }
                    </Text>
                </View>

                {/* Investigation overview */}
                <AdminSection
                    title="Investigation Overview"
                    description="Thông tin chính phục vụ điều tra"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminSecurityInfoRow
                            label="Risk score"
                            value={`${event.riskScore}/100`}
                            warning={
                                event.riskScore >=
                                60
                            }
                        />

                        <AdminSecurityInfoRow
                            label="Source"
                            value={
                                event.source
                            }
                        />

                        <AdminSecurityInfoRow
                            label="Detected"
                            value={
                                event.detectedAt
                            }
                        />

                        <AdminSecurityInfoRow
                            label="Last seen"
                            value={
                                event.lastSeenAt
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* User */}
                {(event.userId ||
                    event.authId ||
                    event.emailMasked ||
                    event.role) && (
                        <AdminSection
                            title="User Context"
                            description="Thông tin tài khoản liên quan"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                {event.userId ? (
                                    <AdminSecurityInfoRow
                                        label="User ID"
                                        value={
                                            event.userId
                                        }
                                    />
                                ) : null}

                                {event.authId ? (
                                    <AdminSecurityInfoRow
                                        label="Auth ID"
                                        value={
                                            event.authId
                                        }
                                    />
                                ) : null}

                                {event.emailMasked ? (
                                    <AdminSecurityInfoRow
                                        label="Email"
                                        value={
                                            event.emailMasked
                                        }
                                    />
                                ) : null}

                                {event.role ? (
                                    <AdminSecurityInfoRow
                                        label="Role"
                                        value={
                                            event.role
                                        }
                                        showDivider={
                                            false
                                        }
                                    />
                                ) : null}
                            </View>
                        </AdminSection>
                    )}

                {/* Session */}
                {(event.sessionId ||
                    event.sessionState ||
                    event.ip ||
                    event.previousIp ||
                    event.userAgent ||
                    event.device) && (
                        <AdminSection
                            title="Session & Client"
                            description="Ngữ cảnh thiết bị và kết nối"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                {event.sessionId ? (
                                    <AdminSecurityInfoRow
                                        label="Session ID"
                                        value={
                                            event.sessionId
                                        }
                                        selectable
                                    />
                                ) : null}

                                {event.sessionState ? (
                                    <AdminSecurityInfoRow
                                        label="Session state"
                                        value={
                                            event.sessionState
                                        }
                                        warning={
                                            event.sessionState !==
                                            "ACTIVE"
                                        }
                                    />
                                ) : null}

                                {event.ip ? (
                                    <AdminSecurityInfoRow
                                        label="Current IP"
                                        value={
                                            event.ip
                                        }
                                        selectable
                                    />
                                ) : null}

                                {event.previousIp ? (
                                    <AdminSecurityInfoRow
                                        label="Previous IP"
                                        value={
                                            event.previousIp
                                        }
                                    />
                                ) : null}

                                {event.userAgent ? (
                                    <AdminSecurityInfoRow
                                        label="User-Agent"
                                        value={
                                            event.userAgent
                                        }
                                    />
                                ) : null}

                                {event.device ? (
                                    <AdminSecurityInfoRow
                                        label="Device"
                                        value={
                                            event.device
                                        }
                                        showDivider={
                                            false
                                        }
                                    />
                                ) : null}
                            </View>
                        </AdminSection>
                    )}

                {/* Request */}
                {(event.traceId ||
                    event.requestId ||
                    event.route ||
                    event.method) && (
                        <AdminSection
                            title="Request Context"
                            description="Request và trace liên quan"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                {event.requestId ? (
                                    <AdminSecurityInfoRow
                                        label="Request ID"
                                        value={
                                            event.requestId
                                        }
                                        selectable
                                    />
                                ) : null}

                                {event.traceId ? (
                                    <AdminSecurityInfoRow
                                        label="Trace ID"
                                        value={
                                            event.traceId
                                        }
                                        selectable
                                    />
                                ) : null}

                                {event.method ? (
                                    <AdminSecurityInfoRow
                                        label="Method"
                                        value={
                                            event.method
                                        }
                                    />
                                ) : null}

                                {event.route ? (
                                    <AdminSecurityInfoRow
                                        label="Route"
                                        value={
                                            event.route
                                        }
                                        showDivider={
                                            false
                                        }
                                    />
                                ) : null}
                            </View>
                        </AdminSection>
                    )}

                {/* Detection */}
                <AdminSection
                    title="Detection Rule"
                    description="Rule đã tạo security signal"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminSecurityInfoRow
                            label="Rule"
                            value={
                                event.ruleName
                            }
                        />

                        <AdminSecurityInfoRow
                            label="Reason"
                            value={
                                event.ruleReason
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Token */}
                {(event.tokenState ||
                    event.tokenReuseCount !==
                    undefined) && (
                        <AdminSection
                            title="Token Analysis"
                            description="Chỉ hiển thị trạng thái, không hiển thị token raw"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                {event.tokenState ? (
                                    <AdminSecurityInfoRow
                                        label="Token state"
                                        value={
                                            event.tokenState
                                        }
                                        warning={
                                            event.tokenState !==
                                            "VALID"
                                        }
                                    />
                                ) : null}

                                {event.tokenReuseCount !==
                                    undefined ? (
                                    <AdminSecurityInfoRow
                                        label="Reuse count"
                                        value={String(
                                            event.tokenReuseCount,
                                        )}
                                        warning={
                                            event.tokenReuseCount >
                                            1
                                        }
                                        showDivider={
                                            false
                                        }
                                    />
                                ) : null}
                            </View>

                            <View className="mt-2 rounded-2xl border border-border bg-white p-4">
                                <Text className="text-[10px] leading-4 text-text-secondary">
                                    Access token,
                                    refresh token,
                                    secret và credential
                                    không được hiển thị
                                    trong Security Center.
                                </Text>
                            </View>
                        </AdminSection>
                    )}

                {/* Behavior */}
                {(event.failedLoginCount !==
                    undefined ||
                    event.requestCount !==
                    undefined) && (
                        <AdminSection
                            title="Behavior"
                            description="Chỉ số được dùng khi correlation"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                {event.failedLoginCount !==
                                    undefined ? (
                                    <AdminSecurityInfoRow
                                        label="Login failures"
                                        value={String(
                                            event.failedLoginCount,
                                        )}
                                        warning={
                                            event.failedLoginCount >
                                            5
                                        }
                                    />
                                ) : null}

                                {event.requestCount !==
                                    undefined ? (
                                    <AdminSecurityInfoRow
                                        label="Request count"
                                        value={String(
                                            event.requestCount,
                                        )}
                                        showDivider={
                                            false
                                        }
                                    />
                                ) : null}
                            </View>
                        </AdminSection>
                    )}

                {/* Attack */}
                {(event.attackPattern ||
                    event.matchedPattern) && (
                        <AdminSection
                            title="Attack Pattern"
                            description="Dấu hiệu bất thường trong request"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                {event.attackPattern ? (
                                    <AdminSecurityInfoRow
                                        label="Pattern"
                                        value={
                                            event.attackPattern
                                        }
                                        warning
                                    />
                                ) : null}

                                {event.matchedPattern ? (
                                    <AdminSecurityInfoRow
                                        label="Matched"
                                        value={
                                            event.matchedPattern
                                        }
                                        warning
                                        showDivider={
                                            false
                                        }
                                    />
                                ) : null}
                            </View>
                        </AdminSection>
                    )}

                {/* Timeline */}
                <AdminSection
                    title="Timeline"
                    description="Chuỗi sự kiện theo thời gian"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {event.timeline.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminSecurityTimelineItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        event.timeline.length -
                                        1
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
                        className={`rounded-2xl border p-4 ${event.severity ===
                            "CRITICAL"
                            ? "border-red-200 bg-red-50"
                            : event.severity ===
                                "WARNING"
                                ? "border-amber-200 bg-amber-50"
                                : "border-border bg-white"
                            }`}
                    >
                        <Text
                            className={`text-[11px] leading-5 ${event.severity ===
                                "CRITICAL"
                                ? "text-red-800"
                                : event.severity ===
                                    "WARNING"
                                    ? "text-amber-800"
                                    : "text-text-secondary"
                                }`}
                        >
                            {
                                event.recommendation
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Related investigation */}
                <AdminSection
                    title="Điều tra liên quan"
                    description="Mở dữ liệu phục vụ phân tích sâu hơn"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {event.traceId ? (
                            <RelatedAction
                                icon={Radar}
                                title="Distributed Trace"
                                description={
                                    event.traceId
                                }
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
                        ) : null}

                        <RelatedAction
                            icon={FileText}
                            title="System Logs"
                            description={
                                event.source
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                console.log(
                                    "OPEN SECURITY LOGS:",
                                    event.id,
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Actions */}
                <AdminSection
                    title="Response"
                    description="Thao tác xử lý có kiểm soát"
                >
                    <AdminSecurityActionPanel
                        userId={
                            event.userId
                        }
                        sessionId={
                            event.sessionId
                        }
                        ip={
                            event.ip
                        }
                        incidentOpened={
                            event.incidentOpened
                        }
                        onLockSession={() => {
                            console.log(
                                "LOCK SESSION:",
                                event.sessionId,
                            );
                        }}
                        onLockAccount={() => {
                            console.log(
                                "LOCK ACCOUNT:",
                                event.userId,
                            );
                        }}
                        onBlockIp={() => {
                            console.log(
                                "BLOCK IP:",
                                event.ip,
                            );
                        }}
                        onOpenIncident={() => {
                            console.log(
                                "OPEN INCIDENT:",
                                event.id,
                            );
                        }}
                    />
                </AdminSection>

                {/* Audit */}
                <AdminSection
                    title="Audit Log"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-start gap-3">
                            <AlertTriangle
                                size={17}
                                color="#64748B"
                            />

                            <Text className="flex-1 text-[10px] leading-5 text-text-secondary">
                                Khi nối API thật,
                                mọi response action
                                phải lưu Admin ID,
                                event ID, lý do,
                                timestamp và kết quả
                                thực hiện.
                            </Text>
                        </View>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function RelatedAction({
    icon: Icon,
    title,
    description,
    showDivider = true,
    onPress,
}: {
    icon:
    typeof Radar;

    title: string;

    description: string;

    showDivider?: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {
                        title
                    }
                </Text>

                <Text
                    numberOfLines={
                        1
                    }
                    className="mt-1 text-[10px] text-text-secondary"
                >
                    {
                        description
                    }
                </Text>
            </View>

            <ArrowUpRight
                size={16}
                color="#64748B"
            />
        </Pressable>
    );
}
