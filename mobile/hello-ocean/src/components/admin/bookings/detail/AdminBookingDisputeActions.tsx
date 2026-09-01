import {
    CheckCircle2,
    CircleDollarSign,
    FilePlus2,
    SearchCheck,
    XCircle,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingIncident,
} from "../../../../types/admin/bookingDetail";

type Props = {
    incident: AdminBookingIncident;

    onStartVerification?: () => void;
    onRequestEvidence?: () => void;
    onAcceptComplaint?: () => void;
    onRejectComplaint?: () => void;
    onCreateRefund?: () => void;
};

export default function AdminBookingDisputeActions({
    incident,
    onStartVerification,
    onRequestEvidence,
    onAcceptComplaint,
    onRejectComplaint,
    onCreateRefund,
}: Props) {
    const status =
        incident.status ??
        (incident.resolved
            ? "RESOLVED"
            : "PENDING");

    const finished =
        status === "RESOLVED" ||
        status === "REJECTED";

    if (finished) {
        return (
            <View className="rounded-xl border border-border bg-white px-3 py-3">
                <View className="flex-row items-center gap-2">
                    <CheckCircle2
                        size={18}
                        color="#059669"
                    />

                    <Text className="text-sm font-semibold text-text">
                        Hồ sơ đã kết thúc
                    </Text>
                </View>

                {!!incident.adminConclusion && (
                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        {
                            incident.adminConclusion
                        }
                    </Text>
                )}

                <View className="mt-2 gap-1">
                    {!!incident.resolvedByName && (
                        <ResultRow
                            label="Người xử lý"
                            value={
                                incident.resolvedByName
                            }
                        />
                    )}

                    {!!incident.resolvedAt && (
                        <ResultRow
                            label="Thời gian"
                            value={formatDateTime(
                                incident.resolvedAt,
                            )}
                        />
                    )}

                    {incident.refundAmount !=
                        null && (
                            <ResultRow
                                label="Hoàn khách hàng"
                                value={formatCurrency(
                                    incident.refundAmount,
                                )}
                                danger
                            />
                        )}

                    {incident.providerPayoutAmount !=
                        null && (
                            <ResultRow
                                label="Thanh toán NCC"
                                value={formatCurrency(
                                    incident.providerPayoutAmount,
                                )}
                            />
                        )}
                </View>
            </View>
        );
    }

    return (
        <View className="gap-2">
            <View className="flex-row gap-2">
                <ActionButton
                    label="Bắt đầu xác minh"
                    icon={SearchCheck}
                    variant="primary"
                    onPress={
                        onStartVerification
                    }
                />

                <ActionButton
                    label="Yêu cầu bằng chứng"
                    icon={FilePlus2}
                    variant="outline"
                    onPress={
                        onRequestEvidence
                    }
                />
            </View>

            <View className="flex-row gap-2">
                <ActionButton
                    label="Chấp nhận"
                    icon={CheckCircle2}
                    variant="success"
                    onPress={
                        onAcceptComplaint
                    }
                />

                <ActionButton
                    label="Từ chối"
                    icon={XCircle}
                    variant="danger"
                    onPress={
                        onRejectComplaint
                    }
                />
            </View>

            <Pressable
                onPress={onCreateRefund}
                disabled={!onCreateRefund}
                className="flex-row items-center justify-center gap-2 rounded-xl border border-danger bg-danger/5 py-3 active:bg-danger/10"
            >
                <CircleDollarSign
                    size={18}
                    color="#DC2626"
                />

                <Text className="text-sm font-semibold text-danger">
                    Tạo yêu cầu hoàn tiền
                </Text>
            </Pressable>
        </View>
    );
}

type ActionButtonProps = {
    label: string;
    icon: typeof SearchCheck;

    variant:
    | "primary"
    | "outline"
    | "success"
    | "danger";

    onPress?: () => void;
};

function ActionButton({
    label,
    icon: Icon,
    variant,
    onPress,
}: ActionButtonProps) {
    const styles =
        getButtonStyle(variant);

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-3 active:opacity-80 ${styles.container}`}
        >
            <Icon
                size={17}
                color={
                    styles.iconColor
                }
            />

            <Text
                numberOfLines={1}
                className={`text-xs font-semibold ${styles.text}`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function getButtonStyle(
    variant: ActionButtonProps["variant"],
) {
    switch (variant) {
        case "primary":
            return {
                container:
                    "border-primary bg-primary",
                text: "text-white",
                iconColor: "#FFFFFF",
            };

        case "success":
            return {
                container:
                    "border-success bg-success/10",
                text: "text-success",
                iconColor: "#059669",
            };

        case "danger":
            return {
                container:
                    "border-danger bg-danger/10",
                text: "text-danger",
                iconColor: "#DC2626",
            };

        case "outline":
            return {
                container:
                    "border-border bg-white",
                text: "text-text",
                iconColor: "#2F416D",
            };
    }
}

function ResultRow({
    label,
    value,
    danger = false,
}: {
    label: string;
    value: string;
    danger?: boolean;
}) {
    return (
        <View className="flex-row items-start gap-2">
            <Text className="flex-1 text-xs text-text-secondary">
                {label}
            </Text>

            <Text
                className={`text-right text-xs font-medium ${danger
                    ? "text-danger"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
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

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString("vi-VN");
}
