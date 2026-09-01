import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminAlertStatus,
} from "./AdminAlertItem";

type Props = {
    alertId: string;

    status:
    AdminAlertStatus;

    onAcknowledge?: () => void;

    onInvestigate?: () => void;

    onResolve?: () => void;
};

export default function AdminAlertActionPanel({
    alertId,
    status,
    onAcknowledge,
    onInvestigate,
    onResolve,
}: Props) {
    return (
        <View className="rounded-2xl border border-border bg-white p-4">
            <Text className="text-sm font-semibold text-text">
                Xử lý cảnh báo
            </Text>

            <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                Mọi thay đổi trạng thái
                cần được ghi Audit Log
                khi nối API thật.
            </Text>

            <View className="mt-4 gap-2">
                {status ===
                    "OPEN" ? (
                    <ActionButton
                        label="Xác nhận cảnh báo"
                        onPress={() => {
                            confirmAction(
                                "Xác nhận cảnh báo",
                                "Chuyển cảnh báo sang trạng thái đã xác nhận?",
                                alertId,
                                "ACKNOWLEDGED",
                                onAcknowledge,
                            );
                        }}
                    />
                ) : null}

                {(status ===
                    "OPEN" ||
                    status ===
                    "ACKNOWLEDGED") ? (
                    <ActionButton
                        label="Bắt đầu điều tra"
                        onPress={() => {
                            confirmAction(
                                "Bắt đầu điều tra",
                                "Chuyển cảnh báo sang trạng thái đang điều tra?",
                                alertId,
                                "INVESTIGATING",
                                onInvestigate,
                            );
                        }}
                    />
                ) : null}

                {status !==
                    "RESOLVED" ? (
                    <ActionButton
                        label="Đánh dấu đã xử lý"
                        success
                        onPress={() => {
                            confirmAction(
                                "Đã xử lý",
                                "Đánh dấu cảnh báo này là đã xử lý?",
                                alertId,
                                "RESOLVED",
                                onResolve,
                            );
                        }}
                    />
                ) : (
                    <View className="rounded-xl bg-emerald-50 px-4 py-3">
                        <Text className="text-center text-xs font-medium text-success">
                            Cảnh báo đã được xử lý
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

function ActionButton({
    label,
    success = false,
    onPress,
}: {
    label: string;

    success?: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`items-center justify-center rounded-xl px-4 py-3 ${success
                ? "bg-emerald-50 active:bg-emerald-100"
                : "border border-border bg-white active:bg-cream"
                }`}
        >
            <Text
                className={`text-xs font-medium ${success
                    ? "text-success"
                    : "text-primary"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function confirmAction(
    title: string,
    message: string,
    alertId: string,
    status:
        AdminAlertStatus,
    action?: () => void,
) {
    Alert.alert(
        title,
        message,
        [
            {
                text:
                    "Hủy",
                style:
                    "cancel",
            },

            {
                text:
                    "Xác nhận",

                onPress:
                    () => {
                        console.log(
                            "ALERT STATUS:",
                            {
                                alertId,
                                status,
                            },
                        );

                        action?.();
                    },
            },
        ],
    );
}
