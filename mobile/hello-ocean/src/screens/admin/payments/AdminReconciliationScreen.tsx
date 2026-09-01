import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    AlertTriangle,
    CheckCircle2,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";

import AdminReconciliationListItem from "../../../components/admin/payments/reconciliation/AdminReconciliationListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminReconciliation,
    AdminReconciliationStatusFilter,
} from "../../../types/admin/reconciliation";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminReconciliation"
    >;

const mockReconciliations: AdminReconciliation[] =
    [
        {
            reconciliationId: 8001,

            reconciliationCode:
                "RC-20260807-8001",

            status: "MATCHED",

            paymentId: 9001,
            paymentCode:
                "OCEAN-BK0501",

            bookingId: 501,
            bookingCode:
                "BK-20260806-0501",

            webhookEventId: 10001,

            bankTransactionId:
                "SEPAY-20260806-984512",

            systemAmount: 180000,
            bankAmount: 180000,

            differenceAmount: 0,

            description:
                "Payment và giao dịch ngân hàng khớp hoàn toàn.",

            createdAt:
                "2026-08-07T08:00:00",

            checkedAt:
                "2026-08-07T08:01:00",
        },

        {
            reconciliationId: 8002,

            reconciliationCode:
                "RC-20260807-8002",

            status:
                "AMOUNT_MISMATCH",

            paymentId: 9003,
            paymentCode:
                "OCEAN-BK0503",

            bookingId: 503,
            bookingCode:
                "BK-20260805-0503",

            webhookEventId: 10006,

            bankTransactionId:
                "SEPAY-20260807-220011",

            systemAmount: 320000,
            bankAmount: 300000,

            differenceAmount:
                -20000,

            description:
                "Khách hàng chuyển thiếu 20.000đ so với số tiền Payment.",

            createdAt:
                "2026-08-07T09:00:00",

            checkedAt:
                "2026-08-07T09:02:00",
        },

        {
            reconciliationId: 8003,

            reconciliationCode:
                "RC-20260807-8003",

            status: "UNMATCHED",

            paymentId: null,
            paymentCode: null,

            bookingId: null,
            bookingCode: null,

            webhookEventId: 10003,

            bankTransactionId:
                "SEPAY-20260806-119922",

            systemAmount: null,
            bankAmount: 250000,

            differenceAmount:
                250000,

            description:
                "Có giao dịch ngân hàng nhưng không tìm thấy Payment phù hợp.",

            createdAt:
                "2026-08-07T09:20:00",

            checkedAt:
                "2026-08-07T09:22:00",
        },

        {
            reconciliationId: 8004,

            reconciliationCode:
                "RC-20260807-8004",

            status: "DUPLICATE",

            paymentId: 9001,
            paymentCode:
                "OCEAN-BK0501",

            bookingId: 501,
            bookingCode:
                "BK-20260806-0501",

            webhookEventId: 10002,

            bankTransactionId:
                "SEPAY-20260806-984512",

            systemAmount: 180000,
            bankAmount: 180000,

            differenceAmount: 0,

            description:
                "Webhook trùng cho giao dịch đã được ghi nhận trước đó.",

            createdAt:
                "2026-08-07T10:00:00",

            checkedAt:
                "2026-08-07T10:01:00",
        },

        {
            reconciliationId: 8005,

            reconciliationCode:
                "RC-20260807-8005",

            status:
                "NEED_REVIEW",

            paymentId: 9005,
            paymentCode:
                "OCEAN-BK0505",

            bookingId: 505,
            bookingCode:
                "BK-20260804-0505",

            webhookEventId: null,

            bankTransactionId: null,

            systemAmount: 440000,
            bankAmount: null,

            differenceAmount:
                -440000,

            description:
                "Payment có dữ liệu trên hệ thống nhưng chưa tìm thấy giao dịch ngân hàng tương ứng.",

            createdAt:
                "2026-08-07T10:30:00",

            checkedAt: null,
        },
    ];

const statusOptions: {
    key: AdminReconciliationStatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "MATCHED",
            label: "Đã khớp",
        },
        {
            key: "AMOUNT_MISMATCH",
            label: "Lệch tiền",
        },
        {
            key: "UNMATCHED",
            label: "Chưa khớp",
        },
        {
            key: "DUPLICATE",
            label: "Trùng",
        },
        {
            key: "NEED_REVIEW",
            label: "Cần kiểm tra",
        },
    ];

export default function AdminReconciliationScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState<AdminReconciliationStatusFilter>(
            "ALL",
        );

    const filteredItems =
        useMemo(() => {
            const search =
                normalizeText(
                    keyword,
                );

            return mockReconciliations.filter(
                (item) => {
                    const matchesSearch =
                        !search ||
                        normalizeText(
                            item.reconciliationCode,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            item.paymentCode ??
                            "",
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            item.bookingCode ??
                            "",
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            item.bankTransactionId ??
                            "",
                        ).includes(
                            search,
                        );

                    const matchesStatus =
                        statusFilter ===
                        "ALL" ||
                        item.status ===
                        statusFilter;

                    return (
                        matchesSearch &&
                        matchesStatus
                    );
                },
            );
        }, [
            keyword,
            statusFilter,
        ]);

    const matchedCount =
        mockReconciliations.filter(
            (item) =>
                item.status ===
                "MATCHED",
        ).length;

    const problemCount =
        mockReconciliations.filter(
            (item) =>
                item.status !==
                "MATCHED",
        ).length;

    const getStatusCount = (
        status:
            AdminReconciliationStatusFilter,
    ) => {
        if (status === "ALL") {
            return mockReconciliations.length;
        }

        return mockReconciliations.filter(
            (item) =>
                item.status ===
                status,
        ).length;
    };

    const resetFilter = () => {
        setKeyword("");
        setStatusFilter("ALL");
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Đối soát"
                subtitle={`${mockReconciliations.length} bản ghi`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-3 pb-10 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                <View className="mb-3 flex-row gap-2">
                    <SummaryCard
                        label="Đã khớp"
                        value={String(
                            matchedCount,
                        )}
                        icon={
                            CheckCircle2
                        }
                    />

                    <SummaryCard
                        label="Cần kiểm tra"
                        value={String(
                            problemCount,
                        )}
                        icon={
                            AlertTriangle
                        }
                    />
                </View>

                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm mã đối soát, Payment..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-3"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {statusOptions.map(
                        (option) => (
                            <AdminFilterChip
                                key={
                                    option.key
                                }
                                label={
                                    option.label
                                }
                                count={getStatusCount(
                                    option.key,
                                )}
                                active={
                                    statusFilter ===
                                    option.key
                                }
                                onPress={() => {
                                    setStatusFilter(
                                        option.key,
                                    );
                                }}
                            />
                        ),
                    )}
                </ScrollView>

                <View className="mb-2">
                    <Text className="text-base font-semibold text-text">
                        Kết quả đối soát
                    </Text>

                    <Text className="mt-0.5 text-xs text-text-secondary">
                        {
                            filteredItems.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredItems.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy bản ghi"
                        description="Không có dữ liệu đối soát phù hợp."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilter
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {filteredItems.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminReconciliationListItem
                                    key={
                                        item.reconciliationId
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index <
                                        filteredItems.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminReconciliationDetail",
                                            {
                                                reconciliationId:
                                                    item.reconciliationId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>
        </AdminLayout>
    );
}

type SummaryCardProps = {
    label: string;
    value: string;

    icon:
    typeof CheckCircle2;
};

function SummaryCard({
    label,
    value,
    icon: Icon,
}: SummaryCardProps) {
    return (
        <View className="flex-1 rounded-xl border border-border bg-white p-3">
            <View className="flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                    <Icon
                        size={16}
                        color="#2F416D"
                    />
                </View>

                <Text className="flex-1 text-[11px] text-text-secondary">
                    {label}
                </Text>
            </View>

            <Text className="mt-2 text-lg font-semibold text-text">
                {value}
            </Text>
        </View>
    );
}

function normalizeText(
    value: string,
) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            "",
        );
}
