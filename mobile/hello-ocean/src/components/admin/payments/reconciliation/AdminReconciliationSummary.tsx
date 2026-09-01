import {
    Text,
    View,
} from "react-native";

import type {
    AdminReconciliation,
} from "../../../../types/admin/reconciliation";

import {
    getReconciliationStatusConfig,
} from "./AdminReconciliationListItem";

type Props = {
    item: AdminReconciliation;
};

export default function AdminReconciliationSummary({
    item,
}: Props) {
    const status =
        getReconciliationStatusConfig(
            item.status,
        );

    const StatusIcon =
        status.icon;

    return (
        <View className="rounded-xl border border-border bg-white p-3">
            {/* Trạng thái */}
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
                    <Text className="text-[10px] text-text-secondary">
                        Trạng thái đối soát
                    </Text>

                    <Text
                        className={`mt-0.5 text-base font-semibold ${status.textClass}`}
                    >
                        {status.label}
                    </Text>
                </View>

                <View>
                    <Text className="text-right text-[10px] text-text-secondary">
                        Chênh lệch
                    </Text>

                    <Text
                        className={`mt-0.5 text-lg font-semibold ${item.differenceAmount !==
                            0
                            ? "text-danger"
                            : "text-success"
                            }`}
                    >
                        {formatCurrency(
                            item.differenceAmount,
                        )}
                    </Text>
                </View>
            </View>

            {/* So sánh số tiền */}
            <View className="mt-3 flex-row gap-2 border-t border-border pt-3">
                <AmountItem
                    label="Hệ thống"
                    value={
                        item.systemAmount
                    }
                />

                <View className="w-px bg-border" />

                <AmountItem
                    label="Ngân hàng"
                    value={
                        item.bankAmount
                    }
                />
            </View>
        </View>
    );
}

function AmountItem({
    label,
    value,
}: {
    label: string;
    value?: number | null;
}) {
    return (
        <View className="flex-1">
            <Text className="text-[10px] text-text-secondary">
                {label}
            </Text>

            <Text className="mt-0.5 text-sm font-medium text-text">
                {value == null
                    ? "Không có"
                    : formatCurrency(
                        value,
                    )}
            </Text>
        </View>
    );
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
