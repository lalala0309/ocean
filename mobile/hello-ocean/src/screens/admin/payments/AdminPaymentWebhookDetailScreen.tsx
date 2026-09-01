import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    AlertTriangle,
    ArrowUpRight,
    Banknote,
    CalendarClock,
    CheckCircle2,
    CircleX,
    CopyCheck,
    CreditCard,
    ReceiptText,
    SearchX,
} from "lucide-react-native";
import {
    useMemo,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminPaymentWebhook,
} from "../../../types/admin/paymentWebhook";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminPaymentWebhookDetail"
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

export default function AdminPaymentWebhookDetailScreen({
    navigation,
    route,
}: Props) {
    const webhook =
        useMemo(() => {
            return (
                mockWebhooks.find(
                    (item) =>
                        item.webhookEventId ===
                        route.params
                            .webhookEventId,
                ) ?? null
            );
        }, [
            route.params
                .webhookEventId,
        ]);

    if (!webhook) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết Webhook"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <View className="flex-1 items-center justify-center bg-background px-5">
                    <ReceiptText
                        size={28}
                        color="#64748B"
                    />

                    <Text className="mt-3 text-base font-semibold text-text">
                        Không tìm thấy sự kiện
                    </Text>

                    <Text className="mt-1 text-sm text-text-secondary">
                        Webhook ID:{" "}
                        {
                            route.params
                                .webhookEventId
                        }
                    </Text>
                </View>
            </AdminLayout>
        );
    }

    const status =
        getWebhookStatusConfig(
            webhook.status,
        );

    const StatusIcon =
        status.icon;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết Webhook"
                subtitle={`Event #${webhook.webhookEventId}`}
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
            >
                {/* Trạng thái */}
                <View className="rounded-xl border border-border bg-white p-3">
                    <View className="flex-row items-center gap-2">
                        <View
                            className={`h-10 w-10 items-center justify-center rounded-xl ${status.backgroundClass}`}
                        >
                            <StatusIcon
                                size={19}
                                color={
                                    status.iconColor
                                }
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-[11px] text-text-secondary">
                                Trạng thái xử lý
                            </Text>

                            <Text
                                className={`mt-0.5 text-base font-semibold ${status.textClass}`}
                            >
                                {
                                    status.label
                                }
                            </Text>
                        </View>

                        <Text className="text-lg font-semibold text-primary">
                            {formatCurrency(
                                webhook.amount,
                            )}
                        </Text>
                    </View>
                </View>

                {/* Dữ liệu ngân hàng */}
                <View className="mt-1 overflow-hidden rounded-xl border border-border bg-white">
                    <DetailRow
                        label="Mã giao dịch ngân hàng"
                        value={
                            webhook.bankTransactionId
                        }
                        icon={ReceiptText}
                    />

                    {!!webhook.referenceCode && (
                        <DetailRow
                            label="Reference code"
                            value={
                                webhook.referenceCode
                            }
                            icon={CopyCheck}
                        />
                    )}

                    <DetailRow
                        label="Ngân hàng"
                        value={
                            webhook.bankName ??
                            "Không xác định"
                        }
                        icon={CreditCard}
                    />

                    <DetailRow
                        label="Tài khoản nhận"
                        value={
                            webhook.accountNumber ??
                            "Không có"
                        }
                        icon={Banknote}
                    />

                    <DetailRow
                        label="Thời gian giao dịch"
                        value={formatDateTime(
                            webhook.transactionTime,
                        )}
                        icon={
                            CalendarClock
                        }
                        showDivider={
                            false
                        }
                    />
                </View>

                {/* Nội dung chuyển khoản */}
                <View className="mt-1 rounded-xl border border-border bg-white p-3">
                    <Text className="text-sm font-semibold text-text">
                        Nội dung chuyển khoản
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        {
                            webhook.transferContent
                        }
                    </Text>
                </View>

                {/* Kết quả matching */}
                <View className="mt-1 rounded-xl border border-border bg-white p-3">
                    <Text className="text-sm font-semibold text-text">
                        Kết quả khớp thanh toán
                    </Text>

                    <View className="mt-2 gap-2">
                        <ResultRow
                            label="Payment code"
                            value={
                                webhook.paymentCode ??
                                "Không tìm thấy"
                            }
                        />

                        <ResultRow
                            label="Payment ID"
                            value={
                                webhook.paymentId
                                    ? String(
                                        webhook.paymentId,
                                    )
                                    : "Chưa khớp"
                            }
                        />

                        <ResultRow
                            label="Booking ID"
                            value={
                                webhook.bookingId
                                    ? String(
                                        webhook.bookingId,
                                    )
                                    : "Chưa xác định"
                            }
                        />
                    </View>
                </View>

                {/* Thời gian xử lý */}
                <View className="mt-1 overflow-hidden rounded-xl border border-border bg-white">
                    <DetailRow
                        label="Webhook nhận lúc"
                        value={formatDateTime(
                            webhook.receivedAt,
                        )}
                        icon={
                            CalendarClock
                        }
                    />

                    <DetailRow
                        label="Xử lý lúc"
                        value={
                            webhook.processedAt
                                ? formatDateTime(
                                    webhook.processedAt,
                                )
                                : "Chưa xử lý"
                        }
                        icon={
                            CalendarClock
                        }
                        showDivider={
                            false
                        }
                    />
                </View>

                {/* Lỗi */}
                {!!webhook.errorMessage && (
                    <View className="mt-1 rounded-xl border border-danger/20 bg-danger/5 p-3">
                        <View className="flex-row items-center gap-2">
                            <AlertTriangle
                                size={17}
                                color="#DC2626"
                            />

                            <Text className="text-sm font-semibold text-danger">
                                Chi tiết lỗi
                            </Text>
                        </View>

                        <Text className="mt-2 text-xs leading-5 text-danger">
                            {
                                webhook.errorMessage
                            }
                        </Text>
                    </View>
                )}

                {/* Link Payment */}
                {!!webhook.paymentId && (
                    <View className="mt-1 rounded-xl border border-border bg-white p-3">
                        <Text className="text-sm font-semibold text-text">
                            Thanh toán liên quan
                        </Text>

                        <Text className="mt-1 text-xs leading-5 text-text-secondary">
                            Xem thông tin giao dịch thanh toán đã được webhook này đối chiếu.
                        </Text>

                        <Pressable
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPaymentDetail",
                                    {
                                        paymentId:
                                            webhook.paymentId!,
                                    },
                                );
                            }}
                            className="mt-3 flex-row items-center gap-2 rounded-xl bg-background px-3 py-3 active:bg-cream"
                        >
                            <View className="flex-1">
                                <Text className="text-[10px] text-text-secondary">
                                    Payment ID
                                </Text>

                                <Text className="mt-0.5 text-sm font-medium text-primary">
                                    #
                                    {
                                        webhook.paymentId
                                    }
                                </Text>
                            </View>

                            <ArrowUpRight
                                size={18}
                                color="#2F416D"
                            />
                        </Pressable>
                    </View>
                )}
            </ScrollView>
        </AdminLayout>
    );
}

type DetailRowProps = {
    label: string;
    value: string;

    icon: typeof ReceiptText;

    showDivider?: boolean;
};

function DetailRow({
    label,
    value,
    icon: Icon,
    showDivider = true,
}: DetailRowProps) {
    return (
        <View
            className={`flex-row items-start gap-2 px-3 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={15}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text
                    selectable
                    className="mt-0.5 text-sm font-medium text-text"
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}

function ResultRow({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <View className="flex-row items-start gap-2">
            <Text className="flex-1 text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="text-right text-xs font-medium text-text">
                {value}
            </Text>
        </View>
    );
}

function getWebhookStatusConfig(
    status: AdminPaymentWebhook["status"],
) {
    switch (status) {
        case "RECEIVED":
            return {
                label: "Đã nhận",
                icon: CalendarClock,
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
                iconColor:
                    "#2F416D",
            };

        case "PROCESSED":
            return {
                label: "Đã xử lý",
                icon: CheckCircle2,
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
                iconColor:
                    "#059669",
            };

        case "DUPLICATE":
            return {
                label: "Giao dịch trùng",
                icon: CopyCheck,
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
                iconColor:
                    "#D97706",
            };

        case "UNMATCHED":
            return {
                label: "Không khớp",
                icon: SearchX,
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
                iconColor:
                    "#D97706",
            };

        case "FAILED":
            return {
                label: "Xử lý thất bại",
                icon: CircleX,
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
                iconColor:
                    "#DC2626",
            };
    }
}

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        },
    );
}
