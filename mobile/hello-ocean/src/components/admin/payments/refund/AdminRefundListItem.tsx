import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    CircleX,
    Clock3,
    Landmark,
    LoaderCircle,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminRefund,
} from "../../../../types/admin/refund";

type Props = {
    refund: AdminRefund;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminRefundListItem({
    refund,
    showDivider = true,
    onPress,
}: Props) {
    const status =
        getRefundStatusConfig(
            refund.status,
        );

    const StatusIcon =
        status.icon;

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
                    {refund.customerAvatarUrl ? (
                        <Image
                            source={{
                                uri:
                                    refund.customerAvatarUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <Landmark
                            size={19}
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
                                    refund.refundCode
                                }
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-0.5 text-[11px] text-text-secondary"
                            >
                                {
                                    refund.customerName
                                }
                                {" · "}
                                {
                                    refund.bookingCode
                                }
                            </Text>
                        </View>

                        <View
                            className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${status.backgroundClass}`}
                        >
                            <StatusIcon
                                size={11}
                                color={
                                    status.iconColor
                                }
                            />

                            <Text
                                className={`text-[9px] font-medium ${status.textClass}`}
                            >
                                {
                                    status.label
                                }
                            </Text>
                        </View>
                    </View>

                    <View className="mt-2 flex-row items-end justify-between gap-2">
                        <View className="flex-1">
                            <Text className="text-[10px] text-text-secondary">
                                Số tiền hoàn
                            </Text>

                            <Text className="mt-0.5 text-base font-semibold text-danger">
                                {formatCurrency(
                                    refund.amount,
                                )}
                            </Text>
                        </View>

                        <Text className="text-[10px] text-text-secondary">
                            {formatDate(
                                refund.createdAt,
                            )}
                        </Text>
                    </View>

                    <View className="mt-2 flex-row items-center gap-2">
                        <Text
                            numberOfLines={1}
                            className="flex-1 text-[10px] text-text-secondary"
                        >
                            {getRefundReasonLabel(
                                refund.reason,
                            )}
                        </Text>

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

export function getRefundStatusConfig(
    status: AdminRefund["status"],
) {
    switch (status) {
        case "WAITING_BANK_INFO":
            return {
                label: "Chờ tài khoản",
                icon: AlertCircle,
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
                iconColor:
                    "#D97706",
            };

        case "PENDING":
            return {
                label: "Chờ xử lý",
                icon: Clock3,
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
                iconColor:
                    "#2F416D",
            };

        case "PROCESSING":
            return {
                label: "Đang xử lý",
                icon: LoaderCircle,
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
                iconColor:
                    "#2F416D",
            };

        case "COMPLETED":
            return {
                label: "Đã hoàn tiền",
                icon: CheckCircle2,
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
                iconColor:
                    "#059669",
            };

        case "FAILED":
            return {
                label: "Thất bại",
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

export function getRefundReasonLabel(
    reason: AdminRefund["reason"],
) {
    switch (reason) {
        case "BOOKING_CANCELLED":
            return "Booking bị hủy";

        case "SERVICE_FAILED":
            return "Dịch vụ không thể thực hiện";

        case "DISPUTE_ACCEPTED":
            return "Khiếu nại được chấp nhận";

        case "DUPLICATE_PAYMENT":
            return "Thanh toán trùng";

        case "OTHER":
            return "Lý do khác";
    }
}

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}

function formatDate(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleDateString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}
