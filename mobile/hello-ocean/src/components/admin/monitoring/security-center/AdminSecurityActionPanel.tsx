import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    userId?: string;

    sessionId?: string;

    ip?: string;

    incidentOpened?: boolean;

    onLockSession?: () => void;

    onLockAccount?: () => void;

    onBlockIp?: () => void;

    onOpenIncident?: () => void;
};

export default function AdminSecurityActionPanel({
    userId,
    sessionId,
    ip,
    incidentOpened = false,
    onLockSession,
    onLockAccount,
    onBlockIp,
    onOpenIncident,
}: Props) {
    return (
        <View className="rounded-2xl border border-border bg-white p-4">
            <Text className="text-sm font-semibold text-text">
                Phản ứng bảo mật
            </Text>

            <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                Các thao tác nhạy cảm phải ghi Audit Log và yêu cầu lý do xử lý.
            </Text>

            <View className="mt-4 gap-2">
                {sessionId ? (
                    <ActionButton
                        label="Khóa phiên đăng nhập"
                        onPress={() => {
                            confirmAction(
                                "Khóa session",
                                `Khóa session ${sessionId}?`,
                                onLockSession,
                            );
                        }}
                    />
                ) : null}

                {userId ? (
                    <ActionButton
                        label="Khóa tài khoản"
                        danger
                        onPress={() => {
                            confirmAction(
                                "Khóa tài khoản",
                                `Khóa tài khoản ${userId}?`,
                                onLockAccount,
                            );
                        }}
                    />
                ) : null}

                {ip ? (
                    <ActionButton
                        label="Chặn IP có thời hạn"
                        danger
                        onPress={() => {
                            confirmAction(
                                "Chặn IP",
                                `Chặn ${ip} trong một khoảng thời gian?`,
                                onBlockIp,
                            );
                        }}
                    />
                ) : null}

                {!incidentOpened ? (
                    <ActionButton
                        label="Mở incident"
                        onPress={() => {
                            confirmAction(
                                "Mở incident",
                                "Tạo incident để tiếp tục điều tra sự kiện này?",
                                onOpenIncident,
                            );
                        }}
                    />
                ) : (
                    <View className="rounded-xl bg-sky px-4 py-3">
                        <Text className="text-center text-xs font-medium text-primary">
                            Incident đã được mở
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

function ActionButton({
    label,
    danger = false,
    onPress,
}: {
    label: string;

    danger?: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`items-center justify-center rounded-xl px-4 py-3 ${danger
                ? "bg-red-50 active:bg-red-100"
                : "border border-border bg-white active:bg-cream"
                }`}
        >
            <Text
                className={`text-xs font-medium ${danger
                    ? "text-danger"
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
    action?: () => void,
) {
    Alert.alert(
        title,
        message,
        [
            {
                text: "Hủy",
                style: "cancel",
            },
            {
                text: "Xác nhận",
                style:
                    title.includes(
                        "Khóa",
                    ) ||
                        title.includes(
                            "Chặn",
                        )
                        ? "destructive"
                        : "default",

                onPress:
                    action,
            },
        ],
    );
}
