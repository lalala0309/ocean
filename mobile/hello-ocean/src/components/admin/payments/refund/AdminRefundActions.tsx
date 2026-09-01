import {
    CheckCircle2,
    CircleX,
    LoaderCircle,
    RefreshCcw,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminRefund,
} from "../../../../types/admin/refund";

type Props = {
    refund: AdminRefund;

    onStartProcessing?: () => void;

    onComplete?: () => void;

    onFail?: () => void;

    onRetry?: () => void;
};

export default function AdminRefundActions({
    refund,
    onStartProcessing,
    onComplete,
    onFail,
    onRetry,
}: Props) {
    if (
        refund.status ===
        "WAITING_BANK_INFO"
    ) {
        return (
            <View className="rounded-xl border border-warning/20 bg-warning/5 px-3 py-3">
                <Text className="text-sm font-semibold text-warning">
                    Chờ thông tin nhận tiền
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    Khách hàng chưa cung cấp đầy đủ thông tin tài khoản ngân hàng.
                </Text>
            </View>
        );
    }

    if (
        refund.status ===
        "COMPLETED"
    ) {
        return (
            <View className="rounded-xl border border-success/20 bg-success/5 px-3 py-3">
                <View className="flex-row items-center gap-2">
                    <CheckCircle2
                        size={18}
                        color="#059669"
                    />

                    <Text className="text-sm font-semibold text-success">
                        Hoàn tiền đã hoàn tất
                    </Text>
                </View>

                {!!refund.completedAt && (
                    <Text className="mt-1 text-xs text-text-secondary">
                        Hoàn tất lúc{" "}
                        {formatDateTime(
                            refund.completedAt,
                        )}
                    </Text>
                )}
            </View>
        );
    }

    if (
        refund.status ===
        "FAILED"
    ) {
        return (
            <View className="gap-2">
                <View className="rounded-xl border border-danger/20 bg-danger/5 px-3 py-3">
                    <View className="flex-row items-center gap-2">
                        <CircleX
                            size={18}
                            color="#DC2626"
                        />

                        <Text className="text-sm font-semibold text-danger">
                            Hoàn tiền thất bại
                        </Text>
                    </View>
                </View>

                <Pressable
                    onPress={onRetry}
                    className="flex-row items-center justify-center gap-2 rounded-xl bg-primary py-3 active:opacity-85"
                >
                    <RefreshCcw
                        size={17}
                        color="#FFFFFF"
                    />

                    <Text className="text-sm font-semibold text-white">
                        Xử lý lại
                    </Text>
                </Pressable>
            </View>
        );
    }

    if (
        refund.status ===
        "PENDING"
    ) {
        return (
            <Pressable
                onPress={
                    onStartProcessing
                }
                className="flex-row items-center justify-center gap-2 rounded-xl bg-primary py-3 active:opacity-85"
            >
                <LoaderCircle
                    size={17}
                    color="#FFFFFF"
                />

                <Text className="text-sm font-semibold text-white">
                    Bắt đầu xử lý
                </Text>
            </Pressable>
        );
    }

    return (
        <View className="gap-2">
            <View className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-3">
                <Text className="text-sm font-semibold text-primary">
                    Đang xử lý hoàn tiền
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    Sau khi chuyển khoản thủ công, Admin cập nhật kết quả bên dưới.
                </Text>
            </View>

            <View className="flex-row gap-2">
                <Pressable
                    onPress={onFail}
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-danger bg-danger/5 py-3 active:bg-danger/10"
                >
                    <CircleX
                        size={16}
                        color="#DC2626"
                    />

                    <Text className="text-xs font-semibold text-danger">
                        Thất bại
                    </Text>
                </Pressable>

                <Pressable
                    onPress={onComplete}
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-success py-3 active:opacity-85"
                >
                    <CheckCircle2
                        size={16}
                        color="#FFFFFF"
                    />

                    <Text className="text-xs font-semibold text-white">
                        Đã hoàn tiền
                    </Text>
                </Pressable>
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
    );
}
