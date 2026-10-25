import type { RouteProp } from "@react-navigation/native";
import {
    CalendarClock,
    Save,
    ShieldAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminProtectionSelect from "../../../../components/admin/monitoring/gateway/protection/AdminProtectionSelect";

import AdminProtectionRuleFormSection from "../../../../components/admin/monitoring/gateway/protection/AdminProtectionRuleFormSection";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type FormRoute =
    RouteProp<
        AdminStackParamList,
        "AdminGatewayProtectionRuleForm"
    >;

type RuleType =
    | "RATE_LIMIT"
    | "BLOCK_IP"
    | "WHITELIST"
    | "BLACKLIST";

type RuleScope =
    | "IP"
    | "ACCOUNT"
    | "ROUTE"
    | "ROLE";

type DurationType =
    | "1H"
    | "6H"
    | "24H"
    | "7D"
    | "PERMANENT";

type FormData = {
    type: RuleType;

    scope: RuleScope;

    target: string;

    limit: string;

    period: string;

    duration: DurationType;

    reason: string;
};

const RULE_TYPE_OPTIONS = [
    {
        label:
            "Rate limit",
        value:
            "RATE_LIMIT",
    },
    {
        label:
            "Block IP",
        value:
            "BLOCK_IP",
    },
    {
        label:
            "Whitelist",
        value:
            "WHITELIST",
    },
    {
        label:
            "Blacklist",
        value:
            "BLACKLIST",
    },
] satisfies {
    label: string;
    value: RuleType;
}[];

const SCOPE_OPTIONS = [
    {
        label:
            "IP",
        value:
            "IP",
    },
    {
        label:
            "Tài khoản",
        value:
            "ACCOUNT",
    },
    {
        label:
            "Route",
        value:
            "ROUTE",
    },
    {
        label:
            "Vai trò",
        value:
            "ROLE",
    },
] satisfies {
    label: string;
    value: RuleScope;
}[];

const DURATION_OPTIONS = [
    {
        label:
            "1 giờ",
        value:
            "1H",
    },
    {
        label:
            "6 giờ",
        value:
            "6H",
    },
    {
        label:
            "24 giờ",
        value:
            "24H",
    },
    {
        label:
            "7 ngày",
        value:
            "7D",
    },
    {
        label:
            "Không giới hạn",
        value:
            "PERMANENT",
    },
] satisfies {
    label: string;
    value: DurationType;
}[];

const MOCK_EDIT_DATA:
    Record<
        string,
        FormData
    > = {
    "RL-001": {
        type:
            "RATE_LIMIT",

        scope:
            "ROUTE",

        target:
            "/api/auth/login",

        limit:
            "20",

        period:
            "60",

        duration:
            "PERMANENT",

        reason:
            "Giảm nguy cơ brute-force và request đăng nhập bất thường.",
    },

    "IP-014": {
        type:
            "BLOCK_IP",

        scope:
            "IP",

        target:
            "103.92.28.41",

        limit:
            "",

        period:
            "",

        duration:
            "24H",

        reason:
            "Tần suất request bất thường.",
    },
};

export default function AdminGatewayProtectionRuleFormScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<FormRoute>();

    const ruleId =
        route.params
            ?.ruleId;

    const isEditing =
        Boolean(
            ruleId,
        );

    const initialData =
        useMemo<FormData>(
            () => {
                if (
                    ruleId &&
                    MOCK_EDIT_DATA[
                    ruleId
                    ]
                ) {
                    return MOCK_EDIT_DATA[
                        ruleId
                    ];
                }

                return {
                    type:
                        "RATE_LIMIT",

                    scope:
                        "IP",

                    target:
                        "",

                    limit:
                        "60",

                    period:
                        "60",

                    duration:
                        "24H",

                    reason:
                        "",
                };
            },
            [
                ruleId,
            ],
        );

    const [
        form,
        setForm,
    ] =
        useState<FormData>(
            initialData,
        );

    const updateField = <
        K extends keyof FormData,
    >(
        key: K,
        value:
            FormData[K],
    ) => {
        setForm(
            (current) => ({
                ...current,
                [key]:
                    value,
            }),
        );
    };

    const isRateLimit =
        form.type ===
        "RATE_LIMIT";

    const isIpRule =
        form.type ===
        "BLOCK_IP" ||
        form.type ===
        "BLACKLIST" ||
        form.type ===
        "WHITELIST";

    const availableScopes =
        isIpRule
            ? SCOPE_OPTIONS.filter(
                (item) =>
                    item.value ===
                    "IP",
            )
            : SCOPE_OPTIONS;

    const targetPlaceholder =
        getTargetPlaceholder(
            form.scope,
        );

    const handleSave =
        () => {
            const target =
                form.target.trim();

            const reason =
                form.reason.trim();

            if (!target) {
                console.log(
                    "Target required",
                );

                return;
            }

            if (!reason) {
                console.log(
                    "Reason required",
                );

                return;
            }

            if (
                isRateLimit &&
                (!form.limit.trim() ||
                    !form.period.trim())
            ) {
                console.log(
                    "Rate limit configuration required",
                );

                return;
            }

            console.log(
                isEditing
                    ? "UPDATE PROTECTION RULE"
                    : "CREATE PROTECTION RULE",
                {
                    ruleId,
                    ...form,
                },
            );

            navigation.goBack();
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title={
                    isEditing
                        ? "Chỉnh sửa rule"
                        : "Thêm rule"
                }
                subtitle="Gateway Protection"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <Text className="text-xl font-bold text-text">
                        {isEditing
                            ? "Cập nhật Protection Rule"
                            : "Tạo Protection Rule"}
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Thiết lập phạm vi,
                        điều kiện, thời hạn
                        và lý do áp dụng rule
                        tại API Gateway.
                    </Text>
                </View>

                {/* Type */}
                <AdminProtectionRuleFormSection
                    title="Loại rule"
                    description="Chọn cơ chế bảo vệ cần áp dụng"
                >
                    <AdminProtectionSelect
                        value={
                            form.type
                        }
                        options={
                            RULE_TYPE_OPTIONS
                        }
                        onChange={(
                            value,
                        ) => {
                            updateField(
                                "type",
                                value,
                            );

                            if (
                                value !==
                                "RATE_LIMIT"
                            ) {
                                updateField(
                                    "scope",
                                    "IP",
                                );
                            }
                        }}
                    />
                </AdminProtectionRuleFormSection>

                {/* Scope */}
                <AdminProtectionRuleFormSection
                    title="Phạm vi áp dụng"
                    description="Xác định đối tượng chịu tác động"
                >
                    <View>
                        <Text className="mb-2 text-xs font-medium text-text-secondary">
                            Scope
                        </Text>

                        <AdminProtectionSelect
                            value={
                                form.scope
                            }
                            options={
                                availableScopes
                            }
                            onChange={(
                                value,
                            ) => {
                                updateField(
                                    "scope",
                                    value,
                                );

                                updateField(
                                    "target",
                                    "",
                                );
                            }}
                        />
                    </View>

                    <FormField
                        label="Target"
                        placeholder={
                            targetPlaceholder
                        }
                        value={
                            form.target
                        }
                        onChangeText={(
                            value,
                        ) => {
                            updateField(
                                "target",
                                value,
                            );
                        }}
                        autoCapitalize="none"
                    />
                </AdminProtectionRuleFormSection>

                {/* Rate limit */}
                {isRateLimit && (
                    <AdminProtectionRuleFormSection
                        title="Giới hạn request"
                        description="Thiết lập số request tối đa trong một chu kỳ"
                    >
                        <View className="flex-row gap-2">
                            <View className="flex-1">
                                <FormField
                                    label="Số request"
                                    placeholder="Ví dụ: 20"
                                    value={
                                        form.limit
                                    }
                                    onChangeText={(
                                        value,
                                    ) => {
                                        updateField(
                                            "limit",
                                            value.replace(
                                                /[^0-9]/g,
                                                "",
                                            ),
                                        );
                                    }}
                                    keyboardType="number-pad"
                                />
                            </View>

                            <View className="flex-1">
                                <FormField
                                    label="Chu kỳ (giây)"
                                    placeholder="60"
                                    value={
                                        form.period
                                    }
                                    onChangeText={(
                                        value,
                                    ) => {
                                        updateField(
                                            "period",
                                            value.replace(
                                                /[^0-9]/g,
                                                "",
                                            ),
                                        );
                                    }}
                                    keyboardType="number-pad"
                                />
                            </View>
                        </View>

                        <View className="rounded-lg bg-background px-3 py-3">
                            <Text className="text-xs text-text-secondary">
                                Rule hiện tại:{" "}
                                <Text className="font-semibold text-text">
                                    {form.limit ||
                                        "0"}{" "}
                                    request /{" "}
                                    {form.period ||
                                        "0"}{" "}
                                    giây
                                </Text>
                            </Text>
                        </View>
                    </AdminProtectionRuleFormSection>
                )}

                {/* Duration */}
                <AdminProtectionRuleFormSection
                    title="Thời hạn"
                    description="Rule tạm thời nên có thời gian hết hiệu lực rõ ràng"
                >
                    <View className="flex-row items-center gap-2 rounded-lg bg-background px-3 py-3">
                        <CalendarClock
                            size={16}
                            color="#587C8D"
                        />

                        <Text className="flex-1 text-xs text-text-secondary">
                            Thời hạn áp dụng
                        </Text>
                    </View>

                    <AdminProtectionSelect
                        value={
                            form.duration
                        }
                        options={
                            DURATION_OPTIONS
                        }
                        onChange={(
                            value,
                        ) => {
                            updateField(
                                "duration",
                                value,
                            );
                        }}
                    />
                </AdminProtectionRuleFormSection>

                {/* Reason */}
                <AdminProtectionRuleFormSection
                    title="Lý do"
                    description="Bắt buộc ghi rõ căn cứ thay đổi"
                >
                    <TextInput
                        value={
                            form.reason
                        }
                        onChangeText={(
                            value,
                        ) => {
                            updateField(
                                "reason",
                                value,
                            );
                        }}
                        placeholder="Nhập lý do áp dụng rule..."
                        placeholderTextColor="#94A3B8"
                        multiline
                        textAlignVertical="top"
                        className="min-h-28 rounded-lg border border-border bg-white px-4 py-3 text-sm leading-5 text-text"
                    />
                </AdminProtectionRuleFormSection>

                {/* Review */}
                <AdminProtectionRuleFormSection
                    title="Xác nhận cấu hình"
                    description="Kiểm tra trước khi áp dụng thay đổi"
                >
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        <ReviewRow
                            label="Loại"
                            value={
                                getTypeLabel(
                                    form.type,
                                )
                            }
                        />

                        <ReviewRow
                            label="Scope"
                            value={
                                getScopeLabel(
                                    form.scope,
                                )
                            }
                        />

                        <ReviewRow
                            label="Target"
                            value={
                                form.target ||
                                "Chưa nhập"
                            }
                        />

                        {isRateLimit && (
                            <ReviewRow
                                label="Rate limit"
                                value={`${form.limit || "0"} request / ${form.period || "0"} giây`}
                            />
                        )}

                        <ReviewRow
                            label="Thời hạn"
                            value={
                                getDurationLabel(
                                    form.duration,
                                )
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminProtectionRuleFormSection>

                {/* Notice */}
                <View className="mb-5 flex-row items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <ShieldAlert
                        size={18}
                        color="#D97706"
                    />

                    <Text className="flex-1 text-xs leading-5 text-amber-800">
                        Thay đổi rule bảo
                        vệ có thể ảnh hưởng
                        trực tiếp đến request.
                        Hệ thống cần lưu
                        người thực hiện, thời
                        gian, lý do và cấu
                        hình trước/sau vào
                        Audit Log.
                    </Text>
                </View>

                {/* Save */}
                <Pressable
                    onPress={
                        handleSave
                    }
                    className="mb-8 flex-row items-center justify-center gap-2 rounded-lg bg-[#587C8D] px-4 py-3.5 active:opacity-90"
                >
                    <Save
                        size={17}
                        color="#FFFFFF"
                    />

                    <Text className="text-sm font-semibold text-white">
                        {isEditing
                            ? "Lưu thay đổi"
                            : "Tạo rule"}
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function FormField({
    label,
    value,
    placeholder,
    onChangeText,
    keyboardType,
    autoCapitalize,
}: {
    label: string;

    value: string;

    placeholder: string;

    onChangeText: (
        value: string,
    ) => void;

    keyboardType?:
    | "default"
    | "number-pad";

    autoCapitalize?:
    | "none"
    | "sentences";
}) {
    return (
        <View>
            <Text className="mb-2 text-xs font-medium text-text-secondary">
                {label}
            </Text>

            <TextInput
                value={value}
                onChangeText={
                    onChangeText
                }
                placeholder={
                    placeholder
                }
                placeholderTextColor="#94A3B8"
                keyboardType={
                    keyboardType
                }
                autoCapitalize={
                    autoCapitalize
                }
                className="h-12 rounded-lg border border-border bg-white px-4 text-sm text-text"
            />
        </View>
    );
}

function ReviewRow({
    label,
    value,
    showDivider = true,
}: {
    label: string;

    value: string;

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
                numberOfLines={3}
                className="max-w-[62%] text-right text-xs font-semibold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

function getTargetPlaceholder(
    scope: RuleScope,
) {
    switch (scope) {
        case "IP":
            return "Ví dụ: 103.92.28.41";

        case "ACCOUNT":
            return "User ID hoặc email";

        case "ROUTE":
            return "Ví dụ: /api/auth/login";

        case "ROLE":
            return "CUSTOMER, PROVIDER...";
    }
}

function getTypeLabel(
    type: RuleType,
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
    scope: RuleScope,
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

function getDurationLabel(
    duration: DurationType,
) {
    switch (duration) {
        case "1H":
            return "1 giờ";

        case "6H":
            return "6 giờ";

        case "24H":
            return "24 giờ";

        case "7D":
            return "7 ngày";

        case "PERMANENT":
            return "Không giới hạn";
    }
}
