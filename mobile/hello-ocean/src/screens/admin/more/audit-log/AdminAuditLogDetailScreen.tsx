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

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminAuditActionBadge, {
    type AdminAuditActionType,
} from "../../../../components/admin/more/audit-log/AdminAuditActionBadge";

import AdminAuditInfoRow from "../../../../components/admin/more/audit-log/AdminAuditInfoRow";

import AdminAuditChangeItem from "../../../../components/admin/more/audit-log/AdminAuditChangeItem";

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
        "AdminAuditLogDetail"
    >;

type AuditChange = {
    field: string;
    before?: string;
    after?: string;
};

type AuditDetail = {
    id: string;

    actionLabel: string;

    actionType:
    AdminAuditActionType;

    category: string;

    actorName: string;

    actorId: string;

    actorEmail: string;

    targetType: string;

    targetId: string;

    targetLabel: string;

    timestamp: string;

    ip: string;

    userAgent: string;

    requestId?: string;

    traceId?: string;

    reason?: string;

    changes?: AuditChange[];
};

const DETAILS: Record<
    string,
    AuditDetail
> = {
    "audit-001": {
        id:
            "audit-001",

        actionLabel:
            "Bắt đầu bảo trì Payment Service",

        actionType:
            "ACTION",

        category:
            "MAINTENANCE",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        actorEmail:
            "admin@ocean.vn",

        targetType:
            "SERVICE",

        targetId:
            "payment-service",

        targetLabel:
            "PAYMENT-SERVICE",

        timestamp:
            "16/08/2026 16:47:22",

        ip:
            "172.20.10.2",

        userAgent:
            "Ocean Mobile / Android",

        requestId:
            "req-maint-018",

        traceId:
            "trace-maint-018",

        reason:
            "Nâng cấp payment gateway.",

        changes: [
            {
                field:
                    "maintenanceStatus",

                before:
                    "NORMAL",

                after:
                    "IN_PROGRESS",
            },
        ],
    },

    "audit-002": {
        id:
            "audit-002",

        actionLabel:
            "Gửi thông báo hệ thống",

        actionType:
            "CREATE",

        category:
            "NOTIFICATION",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        actorEmail:
            "admin@ocean.vn",

        targetType:
            "SYSTEM_NOTIFICATION",

        targetId:
            "notification-01",

        targetLabel:
            "Bảo trì hệ thống Ocean",

        timestamp:
            "16/08/2026 16:34:00",

        ip:
            "172.20.10.2",

        userAgent:
            "Ocean Mobile / Android",

        requestId:
            "req-notification-01",
    },

    "audit-003": {
        id:
            "audit-003",

        actionLabel:
            "Chặn IP tạm thời",

        actionType:
            "SECURITY",

        category:
            "SECURITY",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        actorEmail:
            "admin@ocean.vn",

        targetType:
            "IP_ADDRESS",

        targetId:
            "172.20.10.77",

        targetLabel:
            "172.20.10.77",

        timestamp:
            "16/08/2026 16:20:11",

        ip:
            "172.20.10.2",

        userAgent:
            "Ocean Mobile / Android",

        reason:
            "Brute-force suspected.",
    },
};

export default function AdminAuditLogDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        auditId,
    } = route.params;

    const audit =
        DETAILS[auditId];

    if (!audit) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Audit Detail"
                    subtitle={auditId}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy Audit Log.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết Audit Log"
                subtitle={audit.id}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text className="flex-1 text-base font-semibold text-text">
                            {
                                audit.actionLabel
                            }
                        </Text>

                        <AdminAuditActionBadge
                            type={
                                audit.actionType
                            }
                        />
                    </View>

                    <Text className="mt-2 text-[10px] text-text-secondary">
                        {
                            audit.category
                        }
                    </Text>
                </View>

                <AdminSection
                    title="Người thực hiện"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAuditInfoRow
                            label="Admin"
                            value={
                                audit.actorName
                            }
                        />

                        <AdminAuditInfoRow
                            label="Admin ID"
                            value={
                                audit.actorId
                            }
                            selectable
                        />

                        <AdminAuditInfoRow
                            label="Email"
                            value={
                                audit.actorEmail
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Đối tượng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAuditInfoRow
                            label="Loại"
                            value={
                                audit.targetType
                            }
                        />

                        <AdminAuditInfoRow
                            label="ID"
                            value={
                                audit.targetId
                            }
                            selectable
                        />

                        <AdminAuditInfoRow
                            label="Tên"
                            value={
                                audit.targetLabel
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Ngữ cảnh"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAuditInfoRow
                            label="Thời gian"
                            value={
                                audit.timestamp
                            }
                        />

                        <AdminAuditInfoRow
                            label="IP"
                            value={
                                audit.ip
                            }
                            selectable
                        />

                        <AdminAuditInfoRow
                            label="User-Agent"
                            value={
                                audit.userAgent
                            }
                            showDivider={
                                !audit.requestId &&
                                !audit.traceId
                            }
                        />

                        {audit.requestId ? (
                            <AdminAuditInfoRow
                                label="Request ID"
                                value={
                                    audit.requestId
                                }
                                selectable
                                showDivider={
                                    Boolean(
                                        audit.traceId,
                                    )
                                }
                            />
                        ) : null}

                        {audit.traceId ? (
                            <AdminAuditInfoRow
                                label="Trace ID"
                                value={
                                    audit.traceId
                                }
                                selectable
                                showDivider={
                                    false
                                }
                            />
                        ) : null}
                    </View>
                </AdminSection>

                {audit.reason ? (
                    <AdminSection
                        title="Lý do"
                    >
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <Text className="text-[11px] leading-5 text-text-secondary">
                                {
                                    audit.reason
                                }
                            </Text>
                        </View>
                    </AdminSection>
                ) : null}

                {audit.changes &&
                    audit.changes.length >
                    0 ? (
                    <AdminSection
                        title="Thay đổi"
                        description="Giá trị trước và sau thao tác"
                    >
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            {audit.changes.map(
                                (
                                    change,
                                    index,
                                ) => (
                                    <AdminAuditChangeItem
                                        key={
                                            change.field
                                        }
                                        field={
                                            change.field
                                        }
                                        before={
                                            change.before
                                        }
                                        after={
                                            change.after
                                        }
                                        showDivider={
                                            index !==
                                            audit.changes!
                                                .length -
                                            1
                                        }
                                    />
                                ),
                            )}
                        </View>
                    </AdminSection>
                ) : null}

                <AdminSection
                    title="Bảo toàn dữ liệu"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[10px] leading-5 text-text-secondary">
                            Audit Log là dữ liệu chỉ đọc.
                            Admin không được sửa hoặc xóa
                            trực tiếp các bản ghi này.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
