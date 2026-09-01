import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    AlertTriangle,
    CheckCircle2,
    RefreshCcw,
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
import AdminPaymentWebhookListItem from "../../../components/admin/payments/webhook/AdminPaymentWebhookListItem";
import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminPaymentWebhook,
    AdminPaymentWebhookStatusFilter,
} from "../../../types/admin/paymentWebhook";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminPaymentWebhooks"
    >;

const mockWebhooks: AdminPaymentWebhook[] = [
    {
        webhookEventId: 10001,

        status: "PROCESSED",

        bankTransactionId:
            "SEPAY-20260806-984512",

        referenceCode:
            "FT260806984512",

        paymentCode:
            "OCEAN-BK0501",

        amount: 180000,

        transferContent:
            "Thanh toan OCEAN-BK0501",

        bankName: "MB Bank",

        accountNumber:
            "****8899",

        transactionTime:
            "2026-08-06T08:35:00",

        receivedAt:
            "2026-08-06T08:35:04",

        processedAt:
            "2026-08-06T08:35:05",

        paymentId: 9001,

        bookingId: 501,

        errorMessage: null,
    },

    {
        webhookEventId: 10002,

        status: "DUPLICATE",

        bankTransactionId:
            "SEPAY-20260806-984512",

        referenceCode:
            "FT260806984512",

        paymentCode:
            "OCEAN-BK0501",

        amount: 180000,

        transferContent:
            "Thanh toan OCEAN-BK0501",

        bankName: "MB Bank",

        accountNumber:
            "****8899",

        transactionTime:
            "2026-08-06T08:35:00",

        receivedAt:
            "2026-08-06T08:35:10",

        processedAt:
            "2026-08-06T08:35:10",

        paymentId: 9001,

        bookingId: 501,

        errorMessage:
            "Giao dịch đã được xử lý trước đó.",
    },

    {
        webhookEventId: 10003,

        status: "UNMATCHED",

        bankTransactionId:
            "SEPAY-20260806-119922",

        referenceCode:
            "FT260806119922",

        paymentCode: null,

        amount: 250000,

        transferContent:
            "NGUYEN VAN A CHUYEN TIEN",

        bankName:
            "Vietcombank",

        accountNumber:
            "****8899",

        transactionTime:
            "2026-08-06T11:20:00",

        receivedAt:
            "2026-08-06T11:20:03",

        processedAt:
            "2026-08-06T11:20:03",

        paymentId: null,

        bookingId: null,

        errorMessage:
            "Không tìm thấy payment code hợp lệ trong nội dung chuyển khoản.",
    },

    {
        webhookEventId: 10004,

        status: "FAILED",

        bankTransactionId:
            "SEPAY-20260806-221784",

        referenceCode:
            "FT260806221784",

        paymentCode:
            "OCEAN-BK9999",

        amount: 500000,

        transferContent:
            "Thanh toan OCEAN-BK9999",

        bankName:
            "VietinBank",

        accountNumber:
            "****8899",

        transactionTime:
            "2026-08-06T13:10:00",

        receivedAt:
            "2026-08-06T13:10:05",

        processedAt:
            "2026-08-06T13:10:06",

        paymentId: null,

        bookingId: null,

        errorMessage:
            "Không tìm thấy Payment tương ứng với payment code.",
    },

    {
        webhookEventId: 10005,

        status: "RECEIVED",

        bankTransactionId:
            "SEPAY-20260807-111100",

        referenceCode:
            "FT260807111100",

        paymentCode:
            "OCEAN-BK0506",

        amount: 210000,

        transferContent:
            "OCEAN-BK0506",

        bankName: "ACB",

        accountNumber:
            "****8899",

        transactionTime:
            "2026-08-07T01:15:00",

        receivedAt:
            "2026-08-07T01:15:02",

        processedAt: null,

        paymentId: null,

        bookingId: 506,

        errorMessage: null,
    },
];

const statusOptions: {
    key: AdminPaymentWebhookStatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "RECEIVED",
            label: "Đã nhận",
        },
        {
            key: "PROCESSED",
            label: "Đã xử lý",
        },
        {
            key: "UNMATCHED",
            label: "Không khớp",
        },
        {
            key: "DUPLICATE",
            label: "Trùng",
        },
        {
            key: "FAILED",
            label: "Thất bại",
        },
    ];

export default function AdminPaymentWebhooksScreen({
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
        useState<AdminPaymentWebhookStatusFilter>(
            "ALL",
        );

    const filteredWebhooks =
        useMemo(() => {
            const search =
                normalizeText(
                    keyword,
                );

            return mockWebhooks.filter(
                (webhook) => {
                    const matchesSearch =
                        !search ||
                        normalizeText(
                            webhook.bankTransactionId,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            webhook.paymentCode ??
                            "",
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            webhook.transferContent,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            webhook.referenceCode ??
                            "",
                        ).includes(
                            search,
                        );

                    const matchesStatus =
                        statusFilter ===
                        "ALL" ||
                        webhook.status ===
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

    const processedCount =
        mockWebhooks.filter(
            (item) =>
                item.status ===
                "PROCESSED",
        ).length;

    const problemCount =
        mockWebhooks.filter(
            (item) =>
                item.status ===
                "FAILED" ||
                item.status ===
                "UNMATCHED",
        ).length;

    const getStatusCount = (
        status:
            AdminPaymentWebhookStatusFilter,
    ) => {
        if (status === "ALL") {
            return mockWebhooks.length;
        }

        return mockWebhooks.filter(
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
                title="Webhook thanh toán"
                subtitle={`${mockWebhooks.length} sự kiện`}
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
                {/* Tổng quan */}
                <View className="mb-3 flex-row gap-2">
                    <SummaryCard
                        label="Đã xử lý"
                        value={String(
                            processedCount,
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
                    placeholder="Tìm mã giao dịch, payment code..."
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
                        Sự kiện Webhook
                    </Text>

                    <Text className="mt-0.5 text-xs text-text-secondary">
                        {
                            filteredWebhooks.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredWebhooks.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy sự kiện"
                        description="Không có webhook phù hợp với bộ lọc hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilter
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {filteredWebhooks.map(
                            (
                                webhook,
                                index,
                            ) => (
                                <AdminPaymentWebhookListItem
                                    key={
                                        webhook.webhookEventId
                                    }
                                    webhook={
                                        webhook
                                    }
                                    showDivider={
                                        index <
                                        filteredWebhooks.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminPaymentWebhookDetail",
                                            {
                                                webhookEventId:
                                                    webhook.webhookEventId,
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
    icon: typeof RefreshCcw;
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
