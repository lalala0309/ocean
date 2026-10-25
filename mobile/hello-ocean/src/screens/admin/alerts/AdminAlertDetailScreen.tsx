import type { RouteProp } from "@react-navigation/native";
import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import {
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminAlertLevelBadge, {
    type AdminAlertLevel,
} from "../../../components/admin/alerts/AdminAlertLevelBadge";

import AdminAlertInfoRow from "../../../components/admin/alerts/AdminAlertInfoRow";

import AdminAlertTimelineItem, {
    type AdminAlertTimelineData,
} from "../../../components/admin/alerts/AdminAlertTimelineItem";

import AdminAlertActionPanel from "../../../components/admin/alerts/AdminAlertActionPanel";

import AdminAlertRelatedAction from "../../../components/admin/alerts/AdminAlertRelatedAction";

import type {
    AdminAlertStatus,
} from "../../../components/admin/alerts/AdminAlertItem";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminAlertDetail"
    >;

type AlertCategory =
    | "SYSTEM"
    | "SECURITY"
    | "BUSINESS";

type AlertTarget =
    | {
        type: "SERVICE";
        serviceName: string;
    }
    | {
        type: "SECURITY";
        eventId?: string;
    }
    | {
        type: "DATABASE";
        databaseId: string;
    }
    | {
        type: "REDIS";
    }
    | {
        type: "PAYMENT_WEBHOOK";
        webhookEventId: number;
    }
    | {
        type: "REFUND";
        refundId: number;
    }
    | {
        type: "CHAT_REPORT";
        reportId: string;
    };

type AlertDetailData = {
    id: string;

    title: string;

    description: string;

    category:
    AlertCategory;

    categoryLabel:
    string;

    level:
    AdminAlertLevel;

    status:
    AdminAlertStatus;

    source:
    string;

    createdAt:
    string;

    lastSeenAt:
    string;

    occurrenceCount:
    number;

    condition:
    string;

    currentValue?: string;

    threshold?: string;

    target:
    AlertTarget;

    recommendation:
    string;

    timeline:
    AdminAlertTimelineData[];
};

const ALERT_DETAILS: Record<
    string,
    AlertDetailData
> = {
    "alert-payment-latency": {
        id:
            "alert-payment-latency",

        title:
            "Payment Service phản hồi chậm",

        description:
            "p95 của Payment Service vượt ngưỡng cảnh báo trong 10 phút liên tục.",

        category:
            "SYSTEM",

        categoryLabel:
            "Hệ thống",

        level:
            "CRITICAL",

        status:
            "OPEN",

        source:
            "Monitoring / API Traffic",

        createdAt:
            "5 phút trước",

        lastSeenAt:
            "Vừa cập nhật",

        occurrenceCount:
            18,

        condition:
            "p95 > 2.000 ms trong 10 phút",

        currentValue:
            "2.480 ms",

        threshold:
            "2.000 ms",

        target: {
            type:
                "SERVICE",

            serviceName:
                "PAYMENT-SERVICE",
        },

        recommendation:
            "Kiểm tra Service Health, API Traffic và trace của PAYMENT-SERVICE trước khi thay đổi cấu hình hoặc restart service.",

        timeline: [
            {
                id:
                    "payment-01",

                time:
                    "15:52",

                title:
                    "Latency tăng",

                description:
                    "p95 bắt đầu tăng cao hơn mức vận hành bình thường.",

                state:
                    "WARNING",
            },

            {
                id:
                    "payment-02",

                time:
                    "15:58",

                title:
                    "Vượt ngưỡng",

                description:
                    "p95 duy trì trên 2.000 ms trong cửa sổ theo dõi.",

                state:
                    "WARNING",
            },

            {
                id:
                    "payment-03",

                time:
                    "16:03",

                title:
                    "Cảnh báo được tạo",

                description:
                    "Monitoring nâng sự kiện thành cảnh báo nghiêm trọng.",

                state:
                    "ACTION",
            },
        ],
    },

    "alert-login-anomaly": {
        id:
            "alert-login-anomaly",

        title:
            "Đăng nhập bất thường",

        description:
            "Phát hiện nhiều lần đăng nhập thất bại từ cùng một IP trong thời gian ngắn.",

        category:
            "SECURITY",

        categoryLabel:
            "Bảo mật",

        level:
            "CRITICAL",

        status:
            "OPEN",

        source:
            "Security Center",

        createdAt:
            "12 phút trước",

        lastSeenAt:
            "4 phút trước",

        occurrenceCount:
            12,

        condition:
            "Login failure vượt threshold",

        currentValue:
            "12 lần",

        threshold:
            "8 lần / 10 phút",

        target: {
            type:
                "SECURITY",

            eventId:
                "security-event-01",
        },

        recommendation:
            "Mở Security Center để kiểm tra user, IP, session và timeline trước khi khóa tài khoản hoặc block IP.",

        timeline: [
            {
                id:
                    "security-01",

                time:
                    "15:42",

                title:
                    "Login failure tăng",

                description:
                    "Số lần đăng nhập thất bại bắt đầu tăng nhanh.",

                state:
                    "WARNING",
            },

            {
                id:
                    "security-02",

                time:
                    "15:47",

                title:
                    "Security event",

                description:
                    "Security Center tạo sự kiện brute-force suspected.",

                state:
                    "WARNING",
            },

            {
                id:
                    "security-03",

                time:
                    "15:49",

                title:
                    "Cảnh báo được mở",

                description:
                    "Security event được nâng thành cảnh báo cần Admin xử lý.",

                state:
                    "ACTION",
            },
        ],
    },

    "alert-db-pool": {
        id:
            "alert-db-pool",

        title:
            "Database connection pool cao",

        description:
            "Mức sử dụng connection pool đang tiến gần giới hạn cấu hình.",

        category:
            "SYSTEM",

        categoryLabel:
            "Database",

        level:
            "WARNING",

        status:
            "ACKNOWLEDGED",

        source:
            "Database Monitoring",

        createdAt:
            "20 phút trước",

        lastSeenAt:
            "6 phút trước",

        occurrenceCount:
            7,

        condition:
            "Pool usage > 80%",

        currentValue:
            "86%",

        threshold:
            "80%",

        target: {
            type:
                "DATABASE",

            databaseId:
                "ocean-main-db",
        },

        recommendation:
            "Kiểm tra active connection, slow query và khả năng connection leak trước khi tăng pool size.",

        timeline: [
            {
                id:
                    "db-01",

                time:
                    "15:30",

                title:
                    "Pool usage tăng",

                description:
                    "Connection pool tăng lên 82%.",

                state:
                    "WARNING",
            },

            {
                id:
                    "db-02",

                time:
                    "15:37",

                title:
                    "Đạt ngưỡng cảnh báo",

                description:
                    "Pool usage đạt 86%.",

                state:
                    "WARNING",
            },

            {
                id:
                    "db-03",

                time:
                    "15:40",

                title:
                    "Admin xác nhận",

                description:
                    "Cảnh báo đã được chuyển sang trạng thái đã xác nhận.",

                state:
                    "ACTION",
            },
        ],
    },

    "alert-redis-cache": {
        id:
            "alert-redis-cache",

        title:
            "Redis cache miss tăng",

        description:
            "Cache miss ratio tăng cao hơn mức vận hành thông thường.",

        category:
            "SYSTEM",

        categoryLabel:
            "Redis",

        level:
            "WARNING",

        status:
            "INVESTIGATING",

        source:
            "Redis Monitoring",

        createdAt:
            "35 phút trước",

        lastSeenAt:
            "10 phút trước",

        occurrenceCount:
            9,

        condition:
            "Cache miss ratio vượt ngưỡng",

        currentValue:
            "34%",

        threshold:
            "25%",

        target: {
            type:
                "REDIS",
        },

        recommendation:
            "Kiểm tra namespace, TTL, eviction và key pattern trước khi thay đổi cấu hình Redis.",

        timeline: [
            {
                id:
                    "redis-01",

                time:
                    "15:14",

                title:
                    "Cache miss tăng",

                description:
                    "Miss ratio vượt mức bình thường.",

                state:
                    "WARNING",
            },

            {
                id:
                    "redis-02",

                time:
                    "15:18",

                title:
                    "Cảnh báo được tạo",

                description:
                    "Redis monitoring tạo cảnh báo.",

                state:
                    "ACTION",
            },

            {
                id:
                    "redis-03",

                time:
                    "15:28",

                title:
                    "Bắt đầu điều tra",

                description:
                    "Admin bắt đầu kiểm tra Redis Dashboard.",

                state:
                    "ACTION",
            },
        ],
    },

    "alert-webhook": {
        id:
            "alert-webhook",

        title:
            "Webhook chưa khớp",

        description:
            "Có giao dịch payment webhook chưa được đối chiếu thành công.",

        category:
            "BUSINESS",

        categoryLabel:
            "Thanh toán",

        level:
            "WARNING",

        status:
            "OPEN",

        source:
            "Payment Service",

        createdAt:
            "42 phút trước",

        lastSeenAt:
            "15 phút trước",

        occurrenceCount:
            3,

        condition:
            "Webhook reconciliation failed",

        currentValue:
            "3 events",

        target: {
            type:
                "PAYMENT_WEBHOOK",

            webhookEventId:
                101,
        },

        recommendation:
            "Mở chi tiết webhook để kiểm tra trạng thái xử lý và giao dịch liên quan trước khi retry.",

        timeline: [
            {
                id:
                    "webhook-01",

                time:
                    "15:02",

                title:
                    "Webhook received",

                description:
                    "Payment webhook được hệ thống tiếp nhận.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "webhook-02",

                time:
                    "15:03",

                title:
                    "Đối soát thất bại",

                description:
                    "Webhook chưa tìm được giao dịch phù hợp.",

                state:
                    "WARNING",
            },

            {
                id:
                    "webhook-03",

                time:
                    "15:04",

                title:
                    "Cảnh báo được tạo",

                description:
                    "Payment module tạo cảnh báo cần kiểm tra.",

                state:
                    "ACTION",
            },
        ],
    },

    "alert-refund": {
        id:
            "alert-refund",

        title:
            "Hoàn tiền xử lý thất bại",

        description:
            "Refund cần được kiểm tra và xử lý lại.",

        category:
            "BUSINESS",

        categoryLabel:
            "Hoàn tiền",

        level:
            "WARNING",

        status:
            "OPEN",

        source:
            "Payment / Refund",

        createdAt:
            "1 giờ trước",

        lastSeenAt:
            "48 phút trước",

        occurrenceCount:
            2,

        condition:
            "Refund processing failed",

        currentValue:
            "FAILED",

        target: {
            type:
                "REFUND",

            refundId:
                102,
        },

        recommendation:
            "Kiểm tra Refund Detail và trạng thái payment gốc trước khi thực hiện retry.",

        timeline: [
            {
                id:
                    "refund-01",

                time:
                    "14:45",

                title:
                    "Refund requested",

                description:
                    "Yêu cầu hoàn tiền được tạo.",

                state:
                    "NORMAL",
            },

            {
                id:
                    "refund-02",

                time:
                    "14:47",

                title:
                    "Refund failed",

                description:
                    "Quá trình hoàn tiền trả về trạng thái thất bại.",

                state:
                    "WARNING",
            },

            {
                id:
                    "refund-03",

                time:
                    "14:48",

                title:
                    "Cảnh báo được tạo",

                description:
                    "Refund được đưa vào danh sách cảnh báo nghiệp vụ.",

                state:
                    "ACTION",
            },
        ],
    },

    "alert-chat-report": {
        id:
            "alert-chat-report",

        title:
            "Tin nhắn bị báo cáo",

        description:
            "Có báo cáo chat mới cần được Admin xem xét.",

        category:
            "BUSINESS",

        categoryLabel:
            "Kiểm duyệt",

        level:
            "INFO",

        status:
            "OPEN",

        source:
            "Chat Moderation",

        createdAt:
            "1 giờ trước",

        lastSeenAt:
            "52 phút trước",

        occurrenceCount:
            4,

        condition:
            "New chat reports",

        currentValue:
            "4 reports",

        target: {
            type:
                "CHAT_REPORT",

            reportId:
                "report-001",
        },

        recommendation:
            "Mở báo cáo chat để xem nội dung, bằng chứng và lịch sử phòng trước khi xử lý.",

        timeline: [
            {
                id:
                    "chat-01",

                time:
                    "14:38",

                title:
                    "Message reported",

                description:
                    "Người dùng gửi báo cáo đối với tin nhắn.",

                state:
                    "WARNING",
            },

            {
                id:
                    "chat-02",

                time:
                    "14:39",

                title:
                    "Cảnh báo được tạo",

                description:
                    "Hệ thống tạo cảnh báo moderation.",

                state:
                    "ACTION",
            },
        ],
    },
};

export default function AdminAlertDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        alertId,
    } = route.params;

    const alert =
        ALERT_DETAILS[
        alertId
        ];

    if (!alert) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết cảnh báo"
                    subtitle={alertId}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy cảnh báo.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết cảnh báo"
                subtitle={
                    alert.categoryLabel
                }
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
                                    alert.title
                                }
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {
                                    alert.categoryLabel
                                }
                                {" · "}
                                {
                                    formatStatus(
                                        alert.status,
                                    )
                                }
                            </Text>
                        </View>

                        <AdminAlertLevelBadge
                            level={
                                alert.level
                            }
                        />
                    </View>

                    <Text className="mt-3 text-[11px] leading-5 text-text-secondary">
                        {
                            alert.description
                        }
                    </Text>
                </View>

                {/* Alert information */}
                <AdminSection
                    title="Thông tin cảnh báo"
                    description="Nguồn và trạng thái hiện tại"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAlertInfoRow
                            label="Mã cảnh báo"
                            value={
                                alert.id
                            }
                            selectable
                        />

                        <AdminAlertInfoRow
                            label="Nguồn"
                            value={
                                alert.source
                            }
                        />

                        <AdminAlertInfoRow
                            label="Trạng thái"
                            value={
                                formatStatus(
                                    alert.status,
                                )
                            }
                        />

                        <AdminAlertInfoRow
                            label="Xuất hiện"
                            value={
                                alert.createdAt
                            }
                        />

                        <AdminAlertInfoRow
                            label="Lần cuối"
                            value={
                                alert.lastSeenAt
                            }
                        />

                        <AdminAlertInfoRow
                            label="Số lần xuất hiện"
                            value={String(
                                alert.occurrenceCount,
                            )}
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Detection */}
                <AdminSection
                    title="Điều kiện phát hiện"
                    description="Rule hoặc threshold đã kích hoạt cảnh báo"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAlertInfoRow
                            label="Điều kiện"
                            value={
                                alert.condition
                            }
                        />

                        {alert.currentValue ? (
                            <AdminAlertInfoRow
                                label="Giá trị hiện tại"
                                value={
                                    alert.currentValue
                                }
                                warning={
                                    alert.level !==
                                    "INFO"
                                }
                            />
                        ) : null}

                        {alert.threshold ? (
                            <AdminAlertInfoRow
                                label="Ngưỡng"
                                value={
                                    alert.threshold
                                }
                                showDivider={
                                    false
                                }
                            />
                        ) : (
                            <AdminAlertInfoRow
                                label="Ngưỡng"
                                value="Không áp dụng"
                                showDivider={
                                    false
                                }
                            />
                        )}
                    </View>
                </AdminSection>

                {/* Timeline */}
                <AdminSection
                    title="Timeline"
                    description="Diễn biến của cảnh báo"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {alert.timeline.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminAlertTimelineItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        alert.timeline.length -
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
                        className={`rounded-2xl border p-4 ${alert.level ===
                            "CRITICAL"
                            ? "border-red-200 bg-red-50"
                            : alert.level ===
                                "WARNING"
                                ? "border-amber-200 bg-amber-50"
                                : "border-border bg-white"
                            }`}
                    >
                        <Text
                            className={`text-[11px] leading-5 ${alert.level ===
                                "CRITICAL"
                                ? "text-red-800"
                                : alert.level ===
                                    "WARNING"
                                    ? "text-amber-800"
                                    : "text-text-secondary"
                                }`}
                        >
                            {
                                alert.recommendation
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Related module */}
                <AdminSection
                    title="Chức năng liên quan"
                    description="Mở dữ liệu gốc để tiếp tục điều tra"
                >
                    <AdminAlertRelatedAction
                        title={
                            getTargetLabel(
                                alert.target,
                            )
                        }
                        description={
                            getTargetDescription(
                                alert.target,
                            )
                        }
                        onPress={() => {
                            openRelatedModule(
                                navigation,
                                alert.target,
                            );
                        }}
                    />
                </AdminSection>

                {/* Workflow */}
                <AdminSection
                    title="Quy trình xử lý"
                    description="Cập nhật trạng thái cảnh báo"
                >
                    <AdminAlertActionPanel
                        alertId={
                            alert.id
                        }
                        status={
                            alert.status
                        }
                        onAcknowledge={() => {
                            console.log(
                                "ACKNOWLEDGE ALERT:",
                                alert.id,
                            );
                        }}
                        onInvestigate={() => {
                            console.log(
                                "INVESTIGATE ALERT:",
                                alert.id,
                            );
                        }}
                        onResolve={() => {
                            console.log(
                                "RESOLVE ALERT:",
                                alert.id,
                            );
                        }}
                    />
                </AdminSection>

                {/* Audit */}
                <AdminSection
                    title="Audit"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Thao tác quản trị được ghi nhận
                        </Text>

                        <Text className="mt-2 text-[10px] leading-5 text-text-secondary">
                            Khi tích hợp API thật,
                            hệ thống cần lưu Admin ID,
                            alert ID, trạng thái trước
                            và sau, lý do xử lý,
                            timestamp và kết quả thao
                            tác.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function openRelatedModule(
    navigation:
        NavigationProp,

    target:
        AlertTarget,
) {
    if (
        target.type ===
        "SERVICE"
    ) {
        navigation.navigate(
            "AdminServiceHealth",
            {
                serviceName:
                    target.serviceName,
            },
        );

        return;
    }

    if (
        target.type ===
        "SECURITY"
    ) {
        if (
            target.eventId
        ) {
            navigation.navigate(
                "AdminSecurityEventDetail",
                {
                    eventId:
                        target.eventId,
                },
            );
        } else {
            navigation.navigate(
                "AdminSecurityCenter",
            );
        }

        return;
    }

    if (
        target.type ===
        "DATABASE"
    ) {
        navigation.navigate(
            "AdminDatabaseInstanceDetail",
            {
                databaseId:
                    target.databaseId,
            },
        );

        return;
    }

    if (
        target.type ===
        "REDIS"
    ) {
        navigation.navigate(
            "AdminRedisDashboard",
        );

        return;
    }

    if (
        target.type ===
        "PAYMENT_WEBHOOK"
    ) {
        navigation.navigate(
            "AdminPaymentWebhookDetail",
            {
                webhookEventId:
                    target.webhookEventId,
            },
        );

        return;
    }

    if (
        target.type ===
        "REFUND"
    ) {
        navigation.navigate(
            "AdminRefundDetail",
            {
                refundId:
                    target.refundId,
            },
        );

        return;
    }

    navigation.navigate(
        "AdminChatReportDetail",
        {
            reportId:
                target.reportId,
        },
    );
}

function getTargetLabel(
    target:
        AlertTarget,
) {
    if (
        target.type ===
        "SERVICE"
    ) {
        return "Mở Service Health";
    }

    if (
        target.type ===
        "SECURITY"
    ) {
        return "Mở Security Center";
    }

    if (
        target.type ===
        "DATABASE"
    ) {
        return "Mở Database Performance";
    }

    if (
        target.type ===
        "REDIS"
    ) {
        return "Mở Redis Dashboard";
    }

    if (
        target.type ===
        "PAYMENT_WEBHOOK"
    ) {
        return "Mở Payment Webhook";
    }

    if (
        target.type ===
        "REFUND"
    ) {
        return "Mở Refund";
    }

    return "Mở Chat Report";
}

function getTargetDescription(
    target:
        AlertTarget,
) {
    if (
        target.type ===
        "SERVICE"
    ) {
        return target.serviceName;
    }

    if (
        target.type ===
        "SECURITY"
    ) {
        return target.eventId
            ? `Security event ${target.eventId}`
            : "Security Center";
    }

    if (
        target.type ===
        "DATABASE"
    ) {
        return target.databaseId;
    }

    if (
        target.type ===
        "REDIS"
    ) {
        return "Kiểm tra cache, keyspace và Pub/Sub";
    }

    if (
        target.type ===
        "PAYMENT_WEBHOOK"
    ) {
        return `Webhook #${target.webhookEventId}`;
    }

    if (
        target.type ===
        "REFUND"
    ) {
        return `Refund #${target.refundId}`;
    }

    return `Report ${target.reportId}`;
}

function formatStatus(
    status:
        AdminAlertStatus,
) {
    if (
        status === "OPEN"
    ) {
        return "Đang mở";
    }

    if (
        status ===
        "ACKNOWLEDGED"
    ) {
        return "Đã xác nhận";
    }

    if (
        status ===
        "INVESTIGATING"
    ) {
        return "Đang điều tra";
    }

    return "Đã xử lý";
}
