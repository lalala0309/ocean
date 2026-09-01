import {
    AlertTriangle,
    CheckCircle2,
    ChevronRight,
    CircleX,
    Clock3,
    CopyCheck,
    SearchX
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminPaymentWebhook,
} from "../../../../types/admin/paymentWebhook";

type Props = {
    webhook: AdminPaymentWebhook;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminPaymentWebhookListItem({
    webhook,
    showDivider = true,
    onPress,
}: Props) {
    const status =
        getWebhookStatusConfig(
            webhook.status,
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
                <View
                    className={`h-10 w-10 items-center justify-center rounded-xl ${status.backgroundClass}`}
                >
                    <StatusIcon
                        size={18}
                        color={
                            status.iconColor
                        }
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-2">
                        <View className="flex-1">
                            <Text
                                numberOfLines={1}
                                className="text-sm font-semibold text-text"
                            >
                                {
                                    webhook.bankTransactionId
                                }
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-0.5 text-[11px] text-text-secondary"
                            >
                                {webhook.paymentCode ??
                                    "Chưa xác định payment code"}
                            </Text>
                        </View>

                        <View
                            className={`rounded-full px-2 py-1 ${status.backgroundClass}`}
                        >
                            <Text
                                className={`text-[9px] font-medium ${status.textClass}`}
                            >
                                {
                                    status.label
                                }
                            </Text>
                        </View>
                    </View>

                    <View className="mt-2 flex-row items-center justify-between gap-2">
                        <Text className="text-base font-semibold text-primary">
                            {formatCurrency(
                                webhook.amount,
                            )}
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            {formatDateTime(
                                webhook.receivedAt,
                            )}
                        </Text>
                    </View>

                    <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        className="mt-1.5 text-xs text-text-secondary"
                    >
                        {
                            webhook.transferContent
                        }
                    </Text>

                    {!!webhook.errorMessage && (
                        <View className="mt-2 flex-row items-start gap-1.5">
                            <AlertTriangle
                                size={13}
                                color="#DC2626"
                            />

                            <Text
                                numberOfLines={2}
                                className="flex-1 text-[10px] leading-4 text-danger"
                            >
                                {
                                    webhook.errorMessage
                                }
                            </Text>
                        </View>
                    )}

                    <View className="mt-2 flex-row items-center justify-end">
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

export function getWebhookStatusConfig(
    status: AdminPaymentWebhook["status"],
) {
    switch (status) {
        case "RECEIVED":
            return {
                label: "Đã nhận",
                icon: Clock3,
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
                label: "Trùng",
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
                label:
                    "Không khớp",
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
            hour: "2-digit",
            minute: "2-digit",
        },
    );
}
