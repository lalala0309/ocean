import {
    CalendarClock,
    ReceiptText,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminReconciliation,
} from "../../../../types/admin/reconciliation";

type Props = {
    item: AdminReconciliation;
};

export default function AdminReconciliationInformation({
    item,
}: Props) {
    return (
        <View className="gap-2">
            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <InfoRow
                    label="Mã đối soát"
                    value={
                        item.reconciliationCode
                    }
                    icon={ReceiptText}
                />

                <InfoRow
                    label="Mã giao dịch ngân hàng"
                    value={
                        item.bankTransactionId ??
                        "Không có"
                    }
                    icon={ReceiptText}
                />

                <InfoRow
                    label="Thời gian tạo"
                    value={formatDateTime(
                        item.createdAt,
                    )}
                    icon={
                        CalendarClock
                    }
                />

                <InfoRow
                    label="Thời gian kiểm tra"
                    value={
                        item.checkedAt
                            ? formatDateTime(
                                item.checkedAt,
                            )
                            : "Chưa kiểm tra"
                    }
                    icon={
                        CalendarClock
                    }
                    showDivider={
                        false
                    }
                />
            </View>

            {!!item.description && (
                <View className="rounded-xl border border-border bg-white px-3 py-3">
                    <Text className="text-[10px] text-text-secondary">
                        Ghi chú đối soát
                    </Text>

                    <Text className="mt-1 text-sm leading-5 text-text">
                        {
                            item.description
                        }
                    </Text>
                </View>
            )}
        </View>
    );
}

function InfoRow({
    label,
    value,
    icon: Icon,
    showDivider = true,
}: {
    label: string;
    value: string;

    icon:
    typeof ReceiptText;

    showDivider?: boolean;
}) {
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
