import {
    Banknote,
    ChevronRight,
    Clock3,
    CreditCard,
    ReceiptText,
    UserRound,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminPayment,
} from "../../../types/admin/payment";

type Props = {
    payment: AdminPayment;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminPaymentListItem({
    payment,
    showDivider = true,
    onPress,
}: Props) {
    const status =
        getPaymentStatusConfig(
            payment.paymentStatus,
        );

    return (
        <Pressable
            onPress={onPress}
            className={`px-3 py-3 active:bg-background ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-2">
                <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-sky">
                    {payment.customerAvatarUrl ? (
                        <Image
                            source={{
                                uri:
                                    payment.customerAvatarUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <UserRound
                            size={20}
                            color="#2F416D"
                        />
                    )}
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-2">
                        <View className="flex-1">
                            <Text
                                numberOfLines={1}
                                className="text-sm font-semibold text-text"
                            >
                                {
                                    payment.paymentCode
                                }
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-0.5 text-[11px] text-text-secondary"
                            >
                                {
                                    payment.bookingCode
                                }
                                {" · "}
                                {
                                    payment.customerName
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-full px-2 py-1 ${status.backgroundClass}`}
                        >
                            <Text
                                className={`text-[9px] font-medium ${status.textClass}`}
                            >
                                {status.label}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-2 flex-row items-center justify-between gap-2">
                        <View className="flex-row items-center gap-1.5">
                            {payment.paymentMethod ===
                                "ONLINE" ? (
                                <CreditCard
                                    size={14}
                                    color="#64748B"
                                />
                            ) : (
                                <Banknote
                                    size={14}
                                    color="#64748B"
                                />
                            )}

                            <Text className="text-xs text-text-secondary">
                                {payment.paymentMethod ===
                                    "ONLINE"
                                    ? "Online"
                                    : "COD"}
                            </Text>
                        </View>

                        <Text className="text-base font-semibold text-primary">
                            {formatCurrency(
                                payment.amount,
                            )}
                        </Text>
                    </View>

                    <View className="mt-2 flex-row items-center gap-2">
                        <View className="flex-1 flex-row items-center gap-1.5">
                            {payment.bankTransactionId ? (
                                <>
                                    <ReceiptText
                                        size={13}
                                        color="#64748B"
                                    />

                                    <Text
                                        numberOfLines={1}
                                        className="flex-1 text-[10px] text-text-secondary"
                                    >
                                        {
                                            payment.bankTransactionId
                                        }
                                    </Text>
                                </>
                            ) : (
                                <>
                                    <Clock3
                                        size={13}
                                        color="#64748B"
                                    />

                                    <Text
                                        numberOfLines={1}
                                        className="flex-1 text-[10px] text-text-secondary"
                                    >
                                        {getPaymentTimeLabel(
                                            payment,
                                        )}
                                    </Text>
                                </>
                            )}
                        </View>

                        <ChevronRight
                            size={17}
                            color="#94A3B8"
                        />
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

function getPaymentStatusConfig(
    status: AdminPayment["paymentStatus"],
) {
    switch (status) {
        case "UNPAID":
            return {
                label: "Chưa thanh toán",
                backgroundClass:
                    "bg-background",
                textClass:
                    "text-text-secondary",
            };

        case "PENDING":
            return {
                label: "Đang xử lý",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "PAID":
            return {
                label: "Đã thanh toán",
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
            };

        case "FAILED":
            return {
                label: "Thất bại",
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
            };

        case "REFUNDING":
            return {
                label: "Đang hoàn tiền",
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
            };

        case "REFUNDED":
            return {
                label: "Đã hoàn tiền",
                backgroundClass:
                    "bg-sky",
                textClass:
                    "text-primary",
            };
    }
}

function getPaymentTimeLabel(
    payment: AdminPayment,
) {
    if (payment.paidAt) {
        return formatDateTime(
            payment.paidAt,
        );
    }

    return `Tạo ${formatDateTime(
        payment.createdAt,
    )}`;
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
    ).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
