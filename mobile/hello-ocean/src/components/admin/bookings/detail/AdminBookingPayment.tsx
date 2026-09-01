import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Banknote,
    CircleDollarSign,
    MapPin,
    ReceiptText,
    Tag,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminBookingDetail,
} from "../../../../types/admin/bookingDetail";

type Props = {
    booking: AdminBookingDetail;
};

export default function AdminBookingPayment({
    booking,
}: Props) {
    const hasDiscount =
        booking.discountAmount > 0;

    const hasOnlinePaymentInformation =
        !!booking.paymentCode ||
        !!booking.bankTransactionId ||
        !!booking.paidAt;

    return (
        <View className="gap-2">
            {/* Thông tin thanh toán */}
            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <PaymentDetailRow
                    label="Phương thức"
                    value={
                        booking.paymentMethod ===
                            "ONLINE"
                            ? "Thanh toán Online"
                            : "Thanh toán COD"
                    }
                />

                <PaymentDetailRow
                    label="Trạng thái"
                    value={getPaymentStatusLabel(
                        booking.paymentStatus,
                    )}
                />

                {!!booking.paymentCode && (
                    <PaymentDetailRow
                        label="Mã thanh toán"
                        value={
                            booking.paymentCode
                        }
                    />
                )}

                {!!booking.bankTransactionId && (
                    <PaymentDetailRow
                        label="Mã giao dịch"
                        value={
                            booking.bankTransactionId
                        }
                    />
                )}

                {!!booking.paidAt && (
                    <PaymentDetailRow
                        label="Thời gian"
                        value={formatDateTime(
                            booking.paidAt,
                        )}
                        showDivider={
                            false
                        }
                    />
                )}

                {booking.paymentMethod ===
                    "COD" &&
                    !hasOnlinePaymentInformation && (
                        <PaymentDetailRow
                            label="Giao dịch"
                            value="Chưa phát sinh giao dịch ngân hàng"
                            showDivider={
                                false
                            }
                        />
                    )}
            </View>

            {/* Chi tiết số tiền */}
            <View className="rounded-xl border border-border bg-white p-3">
                <Text className="mb-2 text-sm font-black text-text">
                    Chi tiết số tiền
                </Text>

                <AmountRow
                    icon={Banknote}
                    label="Giá gốc dịch vụ"
                    value={
                        booking.originalAmount
                    }
                    lineThrough={
                        hasDiscount
                    }
                />

                {hasDiscount && (
                    <>
                        <AmountRow
                            icon={Tag}
                            label="Giảm giá"
                            value={
                                -booking.discountAmount
                            }
                            danger
                        />

                        <AmountRow
                            icon={
                                CircleDollarSign
                            }
                            label="Giá sau ưu đãi"
                            value={
                                booking.finalServiceAmount
                            }
                        />
                    </>
                )}

                <AmountRow
                    icon={MapPin}
                    label="Phí di chuyển"
                    value={
                        booking.travelFee
                    }
                />

                <AmountRow
                    icon={ReceiptText}
                    label="Phí phụ thu"
                    value={
                        booking.surchargeAmount
                    }
                />

                <View className="my-2 h-px bg-border" />

                <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                        <CircleDollarSign
                            size={19}
                            color="#DC2626"
                        />

                        <Text className="font-black text-text">
                            Tổng thanh toán
                        </Text>
                    </View>

                    <Text className="text-xl font-black text-danger">
                        {formatCurrency(
                            booking.totalAmount,
                        )}
                    </Text>
                </View>
            </View>
        </View>
    );
}

type PaymentDetailRowProps = {
    label: string;
    value: string;
    showDivider?: boolean;
};

function PaymentDetailRow({
    label,
    value,
    showDivider = true,
}: PaymentDetailRowProps) {
    return (
        <View
            className={`flex-row items-start gap-2 px-3 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="w-28 text-sm text-text-secondary">
                {label}:
            </Text>

            <Text
                selectable
                className="flex-1 text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

type AmountRowProps = {
    icon: LucideIcon;

    label: string;
    value: number;

    danger?: boolean;
    lineThrough?: boolean;
};

function AmountRow({
    icon: Icon,
    label,
    value,
    danger = false,
    lineThrough = false,
}: AmountRowProps) {
    return (
        <View className="mb-2 flex-row items-center gap-2">
            <Icon
                size={14}
                color="#64748B"
            />

            <Text className="flex-1 text-sm text-text-secondary">
                {label}
            </Text>

            <Text
                className={`text-sm font-bold ${danger
                    ? "text-danger"
                    : "text-text"
                    } ${lineThrough
                        ? "line-through"
                        : ""
                    }`}
            >
                {formatCurrency(value)}
            </Text>
        </View>
    );
}

function getPaymentStatusLabel(
    status: AdminBookingDetail["paymentStatus"],
) {
    const labels: Record<
        AdminBookingDetail["paymentStatus"],
        string
    > = {
        UNPAID: "Chưa thanh toán",
        PENDING: "Đang xử lý",
        PAID: "Đã thanh toán",
        REFUNDING: "Đang hoàn tiền",
        REFUNDED: "Đã hoàn tiền",
        FAILED: "Thanh toán thất bại",
    };

    return labels[status];
}

function formatCurrency(
    value: number,
) {
    const sign =
        value < 0 ? "-" : "";

    return `${sign}${Math.abs(
        value,
    ).toLocaleString("vi-VN")}đ`;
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
