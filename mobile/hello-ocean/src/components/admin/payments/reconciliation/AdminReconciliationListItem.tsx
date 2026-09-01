import {
    AlertTriangle,
    CheckCircle2,
    ChevronRight,
    CircleHelp,
    CopyCheck,
    SearchX,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminReconciliation,
} from "../../../../types/admin/reconciliation";

type Props = {
    item: AdminReconciliation;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminReconciliationListItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const status =
        getReconciliationStatusConfig(
            item.status,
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
                                    item.reconciliationCode
                                }
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-0.5 text-[11px] text-text-secondary"
                            >
                                {item.paymentCode ??
                                    item.bankTransactionId ??
                                    "Chưa xác định giao dịch"}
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

                    <View className="mt-2 flex-row gap-2">
                        <AmountBox
                            label="Hệ thống"
                            value={
                                item.systemAmount
                            }
                        />

                        <AmountBox
                            label="Ngân hàng"
                            value={
                                item.bankAmount
                            }
                        />
                    </View>

                    <View className="mt-2 flex-row items-center gap-2">
                        <Text className="flex-1 text-[10px] text-text-secondary">
                            Chênh lệch:{" "}
                            <Text
                                className={
                                    item.differenceAmount !==
                                        0
                                        ? "font-medium text-danger"
                                        : "font-medium text-success"
                                }
                            >
                                {formatCurrency(
                                    item.differenceAmount,
                                )}
                            </Text>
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

function AmountBox({
    label,
    value,
}: {
    label: string;
    value?: number | null;
}) {
    return (
        <View className="flex-1 rounded-lg bg-background px-2.5 py-2">
            <Text className="text-[9px] text-text-secondary">
                {label}
            </Text>

            <Text className="mt-0.5 text-xs font-medium text-text">
                {value == null
                    ? "—"
                    : formatCurrency(
                        value,
                    )}
            </Text>
        </View>
    );
}

export function getReconciliationStatusConfig(
    status: AdminReconciliation["status"],
) {
    switch (status) {
        case "MATCHED":
            return {
                label: "Đã khớp",
                icon: CheckCircle2,
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
                iconColor:
                    "#059669",
            };

        case "AMOUNT_MISMATCH":
            return {
                label: "Lệch số tiền",
                icon: AlertTriangle,
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
                iconColor:
                    "#DC2626",
            };

        case "UNMATCHED":
            return {
                label: "Chưa khớp",
                icon: SearchX,
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
                iconColor:
                    "#D97706",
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

        case "NEED_REVIEW":
            return {
                label: "Cần kiểm tra",
                icon: CircleHelp,
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
                iconColor:
                    "#2F416D",
            };
    }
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
