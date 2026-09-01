import {
    CalendarClock,
    CreditCard,
    Landmark,
    ReceiptText,
    UserRound,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminRefund,
} from "../../../../types/admin/refund";

import {
    getRefundReasonLabel,
} from "./AdminRefundListItem";

type Props = {
    refund: AdminRefund;
};

export default function AdminRefundInformation({
    refund,
}: Props) {
    return (
        <View className="gap-2">
            {/* Yêu cầu hoàn tiền */}
            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <InfoRow
                    label="Khách hàng"
                    value={
                        refund.customerName
                    }
                    icon={UserRound}
                />

                <InfoRow
                    label="Lý do hoàn tiền"
                    value={getRefundReasonLabel(
                        refund.reason,
                    )}
                    icon={ReceiptText}
                />

                {!!refund.reasonDetail && (
                    <InfoRow
                        label="Chi tiết"
                        value={
                            refund.reasonDetail
                        }
                        icon={ReceiptText}
                    />
                )}

                <InfoRow
                    label="Ngày tạo yêu cầu"
                    value={formatDateTime(
                        refund.createdAt,
                    )}
                    icon={
                        CalendarClock
                    }
                    showDivider={
                        false
                    }
                />
            </View>

            {/* Ngân hàng */}
            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <InfoRow
                    label="Ngân hàng"
                    value={
                        refund.bankName ??
                        "Chưa cung cấp"
                    }
                    icon={Landmark}
                />

                <InfoRow
                    label="Số tài khoản"
                    value={
                        refund.bankAccountNumber ??
                        "Chưa cung cấp"
                    }
                    icon={CreditCard}
                />

                <InfoRow
                    label="Chủ tài khoản"
                    value={
                        refund.bankAccountName ??
                        "Chưa cung cấp"
                    }
                    icon={UserRound}
                    showDivider={
                        false
                    }
                />
            </View>

            {!!refund.transferReference && (
                <View className="rounded-xl border border-border bg-white px-3 py-3">
                    <Text className="text-[10px] text-text-secondary">
                        Mã giao dịch hoàn tiền
                    </Text>

                    <Text
                        selectable
                        className="mt-1 text-sm font-medium text-text"
                    >
                        {
                            refund.transferReference
                        }
                    </Text>
                </View>
            )}

            {!!refund.failureReason && (
                <View className="rounded-xl border border-danger/20 bg-danger/5 px-3 py-3">
                    <Text className="text-xs font-semibold text-danger">
                        Lý do thất bại
                    </Text>

                    <Text className="mt-1 text-xs leading-5 text-danger">
                        {
                            refund.failureReason
                        }
                    </Text>
                </View>
            )}

            {!!refund.adminNote && (
                <View className="rounded-xl border border-border bg-white px-3 py-3">
                    <Text className="text-[10px] text-text-secondary">
                        Ghi chú Admin
                    </Text>

                    <Text className="mt-1 text-sm leading-5 text-text">
                        {
                            refund.adminNote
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

                <Text className="mt-0.5 text-sm font-medium leading-5 text-text">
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
