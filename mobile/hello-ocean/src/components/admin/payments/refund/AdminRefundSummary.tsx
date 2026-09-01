import {
    CircleDollarSign,
    ReceiptText,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminRefund,
} from "../../../../types/admin/refund";

import {
    getRefundStatusConfig,
} from "./AdminRefundListItem";

type Props = {
    refund: AdminRefund;
};

export default function AdminRefundSummary({
    refund,
}: Props) {
    const status =
        getRefundStatusConfig(
            refund.status,
        );

    const StatusIcon =
        status.icon;

    return (
        <View className="rounded-xl border border-border bg-white p-3">
            <View className="flex-row items-center gap-2">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-danger/10">
                    <CircleDollarSign
                        size={20}
                        color="#DC2626"
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-[10px] text-text-secondary">
                        Số tiền hoàn
                    </Text>

                    <Text className="mt-0.5 text-xl font-semibold text-danger">
                        {formatCurrency(
                            refund.amount,
                        )}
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
                        {status.label}
                    </Text>
                </View>
            </View>

            <View className="mt-3 flex-row items-center gap-2 border-t border-border pt-3">
                <ReceiptText
                    size={14}
                    color="#64748B"
                />

                <Text className="text-xs text-text-secondary">
                    Mã yêu cầu
                </Text>

                <Text className="flex-1 text-right text-xs font-medium text-text">
                    {
                        refund.refundCode
                    }
                </Text>
            </View>
        </View>
    );
}

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}
