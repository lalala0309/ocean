import type { RouteProp } from "@react-navigation/native";
import {
    Ban,
    CalendarClock,
    Gauge,
    Pencil,
    ShieldCheck,
    ShieldX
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
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminProtectionRuleInfoRow from "../../../../components/admin/monitoring/gateway/protection/AdminProtectionRuleInfoRow";

import AdminProtectionRuleAuditItem, {
    type ProtectionAuditAction,
} from "../../../../components/admin/monitoring/gateway/protection/AdminProtectionRuleAuditItem";

import AdminProtectionRuleActionModal, {
    type ProtectionRuleAction,
} from "../../../../components/admin/monitoring/gateway/protection/AdminProtectionRuleActionModal";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminGatewayProtectionRuleDetail"
    >;

type ProtectionRuleStatus =
    | "ACTIVE"
    | "EXPIRED"
    | "DISABLED";

type ProtectionRuleType =
    | "RATE_LIMIT"
    | "BLOCK_IP"
    | "WHITELIST"
    | "BLACKLIST";

type ProtectionScope =
    | "IP"
    | "ACCOUNT"
    | "ROUTE"
    | "ROLE";

type AuditItem = {
    id: string;

    action:
    ProtectionAuditAction;

    description: string;

    actor: string;

    createdAt: string;
};

type ProtectionRuleDetail = {
    id: string;

    type:
    ProtectionRuleType;

    status:
    ProtectionRuleStatus;

    scope:
    ProtectionScope;

    target: string;

    title: string;

    reason: string;

    limit?: string;

    period?: string;

    startsAt: string;

    expiresAt: string;

    createdBy: string;

    createdAt: string;

    updatedBy?: string;

    updatedAt?: string;

    auditHistory:
    AuditItem[];
};

const MOCK_RULES: Record<
    string,
    ProtectionRuleDetail
> = {
    "RL-001": {
        id:
            "RL-001",

        type:
            "RATE_LIMIT",

        status:
            "ACTIVE",

        scope:
            "ROUTE",

        target:
            "/api/auth/login",

        title:
            "Rate limit đăng nhập",

        reason:
            "Giảm nguy cơ brute-force và request đăng nhập bất thường.",

        limit:
            "20 request",

        period:
            "1 phút",

        startsAt:
            "11/08/2026 · 08:00",

        expiresAt:
            "Không giới hạn",

        createdBy:
            "Admin #01",

        createdAt:
            "10/08/2026 · 21:42",

        updatedBy:
            "Admin #01",

        updatedAt:
            "11/08/2026 · 08:00",

        auditHistory: [
            {
                id:
                    "AUD-001",

                action:
                    "UPDATED",

                description:
                    "Giảm giới hạn từ 30 xuống 20 request/phút.",

                actor:
                    "Admin #01",

                createdAt:
                    "11/08 · 08:00",
            },

            {
                id:
                    "AUD-002",

                action:
                    "CREATED",

                description:
                    "Tạo rule rate limit cho endpoint đăng nhập.",

                actor:
                    "Admin #01",

                createdAt:
                    "10/08 · 21:42",
            },
        ],
    },

    "IP-014": {
        id:
            "IP-014",

        type:
            "BLOCK_IP",

        status:
            "ACTIVE",

        scope:
            "IP",

        target:
            "103.92.28.41",

        title:
            "Chặn IP bất thường",

        reason:
            "IP tạo tần suất request bất thường và liên tục truy cập nhiều endpoint trong thời gian ngắn.",

        startsAt:
            "11/08/2026 · 15:30",

        expiresAt:
            "12/08/2026 · 18:00",

        createdBy:
            "Admin #02",

        createdAt:
            "11/08/2026 · 15:30",

        auditHistory: [
            {
                id:
                    "AUD-014",

                action:
                    "CREATED",

                description:
                    "Chặn IP trong thời hạn tạm thời do hành vi request bất thường.",

                actor:
                    "Admin #02",

                createdAt:
                    "11/08 · 15:30",
            },
        ],
    },

    "WL-003": {
        id:
            "WL-003",

        type:
            "WHITELIST",

        status:
            "ACTIVE",

        scope:
            "IP",

        target:
            "192.168.1.0/24",

        title:
            "Whitelist nội bộ",

        reason:
            "Cho phép mạng quản trị nội bộ truy cập theo chính sách hệ thống.",

        startsAt:
            "01/08/2026 · 00:00",

        expiresAt:
            "Không giới hạn",

        createdBy:
            "Admin #01",

        createdAt:
            "01/08/2026 · 00:00",

        auditHistory: [
            {
                id:
                    "AUD-020",

                action:
                    "CREATED",

                description:
                    "Thêm subnet quản trị nội bộ vào whitelist.",

                actor:
                    "Admin #01",

                createdAt:
                    "01/08 · 00:00",
            },
        ],
    },

    "BL-008": {
        id:
            "BL-008",

        type:
            "BLACKLIST",

        status:
            "EXPIRED",

        scope:
            "IP",

        target:
            "45.118.44.21",

        title:
            "Blacklist IP",

        reason:
            "Nguồn IP có dấu hiệu quét endpoint liên tục.",

        startsAt:
            "09/08/2026 · 18:00",

        expiresAt:
            "10/08/2026 · 18:00",

        createdBy:
            "Admin #03",

        createdAt:
            "09/08/2026 · 18:00",

        auditHistory: [
            {
                id:
                    "AUD-031",

                action:
                    "CREATED",

                description:
                    "Thêm IP vào blacklist trong 24 giờ.",

                actor:
                    "Admin #03",

                createdAt:
                    "09/08 · 18:00",
            },
        ],
    },
};

export default function AdminGatewayProtectionRuleDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        ruleId,
    } = route.params;

    const rule =
        MOCK_RULES[
        ruleId
        ];

    const [
        action,
        setAction,
    ] =
        useState<ProtectionRuleAction | null>(
            null,
        );

    if (!rule) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết rule"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-xl border border-border bg-white p-4">
                        <Text className="text-sm font-semibold text-text">
                            Không tìm thấy rule
                        </Text>

                        <Text className="mt-2 text-xs text-text-secondary">
                            Rule {ruleId} không
                            tồn tại hoặc chưa có
                            dữ liệu.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const isBlockRule =
        rule.type ===
        "BLOCK_IP" ||
        rule.type ===
        "BLACKLIST";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết rule"
                subtitle={
                    rule.id
                }
                onBack={() => {
                    navigation.goBack();
                }}
                rightContent={
                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminGatewayProtectionRuleForm",
                                {
                                    ruleId:
                                        rule.id,
                                },
                            );
                        }}
                        className="h-9 w-9 items-center justify-center rounded-lg bg-white/15"
                    >
                        <Pencil
                            size={17}
                            color="#FFFFFF"
                        />
                    </Pressable>
                }
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                            {rule.type ===
                                "RATE_LIMIT" ? (
                                <Gauge
                                    size={18}
                                    color="#2F416D"
                                />
                            ) : isBlockRule ? (
                                <Ban
                                    size={18}
                                    color="#DC2626"
                                />
                            ) : (
                                <ShieldCheck
                                    size={18}
                                    color="#059669"
                                />
                            )}
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-base font-bold text-text">
                                        {
                                            rule.title
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs text-text-secondary">
                                        {
                                            getRuleTypeLabel(
                                                rule.type,
                                            )
                                        }
                                    </Text>
                                </View>

                                <RuleStatusBadge
                                    status={
                                        rule.status
                                    }
                                />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Target */}
                <AdminSection
                    title="Phạm vi áp dụng"
                    description="Đối tượng mà rule đang tác động"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminProtectionRuleInfoRow
                            label="Scope"
                            value={
                                getScopeLabel(
                                    rule.scope,
                                )
                            }
                        />

                        <AdminProtectionRuleInfoRow
                            label="Target"
                            value={
                                rule.target
                            }
                            showDivider={
                                rule.type ===
                                "RATE_LIMIT"
                            }
                        />

                        {rule.type ===
                            "RATE_LIMIT" && (
                                <>
                                    <AdminProtectionRuleInfoRow
                                        label="Giới hạn"
                                        value={
                                            rule.limit ??
                                            "-"
                                        }
                                    />

                                    <AdminProtectionRuleInfoRow
                                        label="Chu kỳ"
                                        value={
                                            rule.period ??
                                            "-"
                                        }
                                        showDivider={
                                            false
                                        }
                                    />
                                </>
                            )}
                    </View>
                </AdminSection>

                {/* Duration */}
                <AdminSection
                    title="Thời hạn"
                    description="Khoảng thời gian rule có hiệu lực"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminProtectionRuleInfoRow
                            label="Bắt đầu"
                            value={
                                rule.startsAt
                            }
                        />

                        <AdminProtectionRuleInfoRow
                            label="Kết thúc"
                            value={
                                rule.expiresAt
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Reason */}
                <AdminSection
                    title="Lý do"
                    description="Căn cứ áp dụng rule"
                >
                    <View className="rounded-xl border border-border bg-white p-4">
                        <Text className="text-sm leading-6 text-text">
                            {
                                rule.reason
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Owner */}
                <AdminSection
                    title="Thông tin quản trị"
                    description="Người tạo và lần cập nhật gần nhất"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <AdminProtectionRuleInfoRow
                            label="Người tạo"
                            value={
                                rule.createdBy
                            }
                        />

                        <AdminProtectionRuleInfoRow
                            label="Thời gian tạo"
                            value={
                                rule.createdAt
                            }
                        />

                        {rule.updatedBy && (
                            <AdminProtectionRuleInfoRow
                                label="Cập nhật bởi"
                                value={
                                    rule.updatedBy
                                }
                            />
                        )}

                        {rule.updatedAt && (
                            <AdminProtectionRuleInfoRow
                                label="Cập nhật lúc"
                                value={
                                    rule.updatedAt
                                }
                                showDivider={
                                    false
                                }
                            />
                        )}
                    </View>
                </AdminSection>

                {/* Audit */}
                <AdminSection
                    title="Lịch sử thay đổi"
                    description="Audit Log của rule"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {rule.auditHistory.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminProtectionRuleAuditItem
                                    key={
                                        item.id
                                    }
                                    action={
                                        item.action
                                    }
                                    description={
                                        item.description
                                    }
                                    actor={
                                        item.actor
                                    }
                                    createdAt={
                                        item.createdAt
                                    }
                                    showDivider={
                                        index !==
                                        rule.auditHistory.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Actions */}
                <AdminSection
                    title="Thao tác"
                    description="Thay đổi trạng thái rule"
                >
                    <View className="gap-2">
                        {rule.status ===
                            "ACTIVE" && (
                                <RuleActionButton
                                    icon={
                                        ShieldX
                                    }
                                    title="Vô hiệu hóa rule"
                                    description="Tạm ngừng áp dụng rule này"
                                    danger
                                    onPress={() => {
                                        setAction(
                                            "DISABLE",
                                        );
                                    }}
                                />
                            )}

                        {rule.status ===
                            "DISABLED" && (
                                <RuleActionButton
                                    icon={
                                        ShieldCheck
                                    }
                                    title="Kích hoạt lại"
                                    description="Áp dụng rule trở lại Gateway"
                                    onPress={() => {
                                        setAction(
                                            "ENABLE",
                                        );
                                    }}
                                />
                            )}

                        {rule.expiresAt !==
                            "Không giới hạn" && (
                                <RuleActionButton
                                    icon={
                                        CalendarClock
                                    }
                                    title="Gia hạn"
                                    description="Cập nhật thời hạn áp dụng"
                                    onPress={() => {
                                        setAction(
                                            "EXTEND",
                                        );
                                    }}
                                />
                            )}

                        {isBlockRule &&
                            rule.status ===
                            "ACTIVE" && (
                                <RuleActionButton
                                    icon={
                                        Ban
                                    }
                                    title="Bỏ chặn"
                                    description="Cho phép đối tượng truy cập trở lại"
                                    danger
                                    onPress={() => {
                                        setAction(
                                            "UNBLOCK",
                                        );
                                    }}
                                />
                            )}
                    </View>
                </AdminSection>
            </AdminScreenContainer>

            <AdminProtectionRuleActionModal
                visible={
                    action !==
                    null
                }
                ruleId={
                    rule.id
                }
                action={
                    action
                }
                onClose={() => {
                    setAction(
                        null,
                    );
                }}
                onConfirm={() => {
                    console.log(
                        "PROTECTION RULE ACTION:",
                        {
                            ruleId:
                                rule.id,
                            action,
                        },
                    );

                    setAction(
                        null,
                    );
                }}
            />
        </AdminLayout>
    );
}

function RuleStatusBadge({
    status,
}: {
    status:
    ProtectionRuleStatus;
}) {
    const configs = {
        ACTIVE: {
            label:
                "ACTIVE",
            container:
                "bg-emerald-50",
            text:
                "text-success",
        },

        EXPIRED: {
            label:
                "EXPIRED",
            container:
                "bg-slate-100",
            text:
                "text-slate-600",
        },

        DISABLED: {
            label:
                "DISABLED",
            container:
                "bg-red-50",
            text:
                "text-danger",
        },
    } as const;

    const config =
        configs[status];

    return (
        <View
            className={`rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-bold ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

function RuleActionButton({
    icon: Icon,
    title,
    description,
    danger = false,
    onPress,
}: {
    icon:
    typeof ShieldCheck;

    title: string;

    description: string;

    danger?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 rounded-xl border p-4 active:opacity-80 ${danger
                ? "border-red-200 bg-red-50"
                : "border-border bg-white"
                }`}
        >
            <View
                className={`h-9 w-9 items-center justify-center rounded-lg ${danger
                    ? "bg-red-100"
                    : "bg-sky"
                    }`}
            >
                <Icon
                    size={16}
                    color={
                        danger
                            ? "#DC2626"
                            : "#2F416D"
                    }
                />
            </View>

            <View className="flex-1">
                <Text
                    className={`text-sm font-semibold ${danger
                        ? "text-danger"
                        : "text-text"
                        }`}
                >
                    {title}
                </Text>

                <Text className="mt-1 text-xs text-text-secondary">
                    {description}
                </Text>
            </View>
        </Pressable>
    );
}

function getRuleTypeLabel(
    type:
        ProtectionRuleType,
) {
    switch (type) {
        case "RATE_LIMIT":
            return "Rate limit";

        case "BLOCK_IP":
            return "Block IP";

        case "WHITELIST":
            return "Whitelist";

        case "BLACKLIST":
            return "Blacklist";
    }
}

function getScopeLabel(
    scope:
        ProtectionScope,
) {
    switch (scope) {
        case "IP":
            return "IP";

        case "ACCOUNT":
            return "Tài khoản";

        case "ROUTE":
            return "Route";

        case "ROLE":
            return "Vai trò";
    }
}
