import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Ban,
    ChevronRight,
    CircleCheck,
    Clock3,
    Gauge,
    ListFilter,
    Plus,
    RefreshCw,
    ShieldCheck,
    ShieldX,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View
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

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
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

type ProtectionRule = {
    id: string;

    type:
    ProtectionRuleType;

    status:
    ProtectionRuleStatus;

    title: string;

    scope: string;

    value: string;

    expiresAt?: string;

    reason: string;

    createdBy: string;
};

const RULES: ProtectionRule[] = [
    {
        id:
            "RL-001",

        type:
            "RATE_LIMIT",

        status:
            "ACTIVE",

        title:
            "Rate limit đăng nhập",

        scope:
            "Route",

        value:
            "/api/auth/login · 20 req/phút",

        expiresAt:
            "Không giới hạn",

        reason:
            "Giảm brute-force đăng nhập",

        createdBy:
            "Admin #01",
    },

    {
        id:
            "IP-014",

        type:
            "BLOCK_IP",

        status:
            "ACTIVE",

        title:
            "Chặn IP bất thường",

        scope:
            "IP",

        value:
            "103.92.28.41",

        expiresAt:
            "12/08/2026 · 18:00",

        reason:
            "Tần suất request bất thường",

        createdBy:
            "Admin #02",
    },

    {
        id:
            "WL-003",

        type:
            "WHITELIST",

        status:
            "ACTIVE",

        title:
            "Whitelist nội bộ",

        scope:
            "IP",

        value:
            "192.168.1.0/24",

        expiresAt:
            "Không giới hạn",

        reason:
            "Mạng quản trị nội bộ",

        createdBy:
            "Admin #01",
    },

    {
        id:
            "BL-008",

        type:
            "BLACKLIST",

        status:
            "EXPIRED",

        title:
            "Blacklist IP",

        scope:
            "IP",

        value:
            "45.118.44.21",

        expiresAt:
            "Đã hết hạn",

        reason:
            "Quét endpoint liên tục",

        createdBy:
            "Admin #03",
    },
];

export default function AdminGatewayProtectionScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Điều khiển bảo vệ"
                subtitle="Rate limit, IP và access rules"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Header */}
                <View className="mb-5">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xl font-bold text-text">
                                Gateway Protection
                            </Text>

                            <Text className="mt-2 text-sm leading-5 text-text-secondary">
                                Quản lý rule bảo
                                vệ API Gateway và
                                kiểm soát nguồn
                                request.
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Refresh protection",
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

                {/* Summary */}
                <View className="mb-5 overflow-hidden rounded-xl border border-border bg-white">
                    <View className="flex-row items-center gap-3 px-4 py-4">
                        <View className="h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
                            <ShieldCheck
                                size={18}
                                color="#059669"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-sm font-semibold text-text">
                                Protection đang hoạt động
                            </Text>

                            <Text className="mt-1 text-xs text-text-secondary">
                                7 rule đang có hiệu lực
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row border-t border-border">
                        <SummaryValue
                            label="Rate limit"
                            value="3"
                            showDivider
                        />

                        <SummaryValue
                            label="Blocked IP"
                            value="2"
                            valueClassName="text-danger"
                            showDivider
                        />

                        <SummaryValue
                            label="Whitelist"
                            value="2"
                            valueClassName="text-success"
                        />
                    </View>
                </View>

                {/* Quick control */}
                <AdminSection
                    title="Kiểm soát nhanh"
                    description="Các nhóm bảo vệ đang được áp dụng"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <ProtectionMenuItem
                            icon={Gauge}
                            title="Rate limit"
                            description="Theo IP, tài khoản, route hoặc vai trò"
                            value="3 rule"
                            onPress={() => {
                                console.log(
                                    "Open rate limit",
                                );
                            }}
                        />

                        <ProtectionMenuItem
                            icon={Ban}
                            title="IP bị chặn"
                            description="Quản lý danh sách block và thời hạn"
                            value="2 IP"
                            onPress={() => {
                                console.log(
                                    "Open blocked IP",
                                );
                            }}
                        />

                        <ProtectionMenuItem
                            icon={CircleCheck}
                            title="Whitelist"
                            description="IP và nguồn được phép ưu tiên"
                            value="2 rule"
                            onPress={() => {
                                console.log(
                                    "Open whitelist",
                                );
                            }}
                        />

                        <ProtectionMenuItem
                            icon={ShieldX}
                            title="Blacklist"
                            description="Nguồn bị từ chối truy cập"
                            value="1 rule"
                            showDivider={false}
                            onPress={() => {
                                console.log(
                                    "Open blacklist",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Toolbar */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Open rule filter",
                            );
                        }}
                        className="flex-1 flex-row items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <ListFilter
                            size={16}
                            color="#587C8D"
                        />

                        <Text className="text-sm font-semibold text-[#587C8D]">
                            Bộ lọc
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminGatewayProtectionRuleForm",
                                {},
                            );
                        }}
                        className="flex-1 flex-row items-center justify-center gap-2 rounded-lg bg-[#587C8D] px-4 py-3 active:opacity-90"
                    >
                        <Plus
                            size={16}
                            color="#FFFFFF"
                        />

                        <Text className="text-sm font-semibold text-white">
                            Thêm rule
                        </Text>
                    </Pressable>
                </View>

                {/* Rules */}
                <AdminSection
                    title="Rule đang quản lý"
                    description="Thay đổi đều phải có lý do và người thực hiện"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {RULES.map(
                            (
                                rule,
                                index,
                            ) => (
                                <ProtectionRuleItem
                                    key={
                                        rule.id
                                    }
                                    rule={
                                        rule
                                    }
                                    showDivider={
                                        index !==
                                        RULES.length -
                                        1
                                    }
                                    onPress={() => { navigation.navigate("AdminGatewayProtectionRuleDetail", { ruleId: rule.id, },); }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Policy */}
                <View className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <View className="flex-row items-center gap-2">
                        <ShieldCheck
                            size={17}
                            color="#D97706"
                        />

                        <Text className="text-sm font-semibold text-amber-800">
                            Quy tắc thay đổi
                        </Text>
                    </View>

                    <Text className="mt-2 text-xs leading-5 text-amber-800">
                        Block IP, blacklist và
                        thay đổi rate limit
                        phải ghi rõ thời hạn,
                        lý do và tài khoản
                        thực hiện. Mọi thay
                        đổi được lưu Audit Log.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function SummaryValue({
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

function ProtectionMenuItem({
    icon: Icon,
    title,
    description,
    value,
    showDivider = true,
    onPress,
}: {
    icon: LucideIcon;

    title: string;

    description: string;

    value: string;

    showDivider?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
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
                <Text className="text-sm font-semibold text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>

            <Text className="text-[11px] font-semibold text-[#587C8D]">
                {value}
            </Text>

            <ChevronRight
                size={16}
                color="#64748B"
            />
        </Pressable>
    );
}

function ProtectionRuleItem({
    rule,
    showDivider = true,
    onPress,
}: {
    rule: ProtectionRule;

    showDivider?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                        <Text className="text-sm font-semibold text-text">
                            {rule.title}
                        </Text>

                        <RuleStatusBadge
                            status={
                                rule.status
                            }
                        />
                    </View>

                    <Text className="mt-1 text-xs text-text-secondary">
                        {rule.scope} ·{" "}
                        {rule.value}
                    </Text>
                </View>

                <ChevronRight
                    size={16}
                    color="#94A3B8"
                />
            </View>

            <View className="mt-3 flex-row items-start gap-2">
                <Clock3
                    size={13}
                    color="#64748B"
                />

                <Text className="flex-1 text-[10px] text-text-secondary">
                    {rule.expiresAt}
                </Text>
            </View>

            <View className="mt-1.5 flex-row items-start gap-2">
                <UserRound
                    size={13}
                    color="#64748B"
                />

                <Text className="flex-1 text-[10px] text-text-secondary">
                    {rule.createdBy}
                </Text>
            </View>
        </Pressable>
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
