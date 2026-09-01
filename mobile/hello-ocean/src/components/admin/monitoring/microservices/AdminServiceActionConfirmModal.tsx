import {
    AlertTriangle,
    X,
} from "lucide-react-native";

import {
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

export type ServiceActionType =
    | "MAINTENANCE"
    | "REMOVE_TRAFFIC"
    | "RESTART"
    | "STOP";

type Props = {
    visible: boolean;

    serviceName: string;

    action:
    ServiceActionType | null;

    onClose: () => void;

    onConfirm: () => void;
};

export default function AdminServiceActionConfirmModal({
    visible,
    serviceName,
    action,
    onClose,
    onConfirm,
}: Props) {
    if (!action) {
        return null;
    }

    const config =
        getActionConfig(action);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View className="flex-1 items-center justify-center bg-black/40 px-5">
                <View className="w-full rounded-3xl bg-white p-5">
                    <View className="flex-row items-start gap-3">
                        <View className="h-11 w-11 items-center justify-center rounded-xl bg-red-50">
                            <AlertTriangle
                                size={21}
                                color="#DC2626"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-lg font-black text-text">
                                {config.title}
                            </Text>

                            <Text className="mt-1 text-xs leading-5 text-text-secondary">
                                Thao tác này có thể
                                ảnh hưởng đến hoạt
                                động của hệ thống.
                            </Text>
                        </View>

                        <Pressable
                            onPress={onClose}
                            className="h-9 w-9 items-center justify-center rounded-xl bg-background"
                        >
                            <X
                                size={18}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <View className="mt-5 rounded-2xl bg-background p-4">
                        <Text className="text-xs font-semibold text-text-secondary">
                            Service
                        </Text>

                        <Text className="mt-1 text-sm font-black text-text">
                            {serviceName}
                        </Text>

                        <Text className="mt-3 text-xs leading-5 text-text-secondary">
                            {config.description}
                        </Text>
                    </View>

                    <View className="mt-5 flex-row gap-3">
                        <Pressable
                            onPress={onClose}
                            className="flex-1 items-center justify-center rounded-xl border border-border bg-white py-3.5 active:bg-cream"
                        >
                            <Text className="text-sm font-bold text-text">
                                Hủy
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={onConfirm}
                            className="flex-1 items-center justify-center rounded-xl bg-danger py-3.5 active:opacity-90"
                        >
                            <Text className="text-sm font-black text-white">
                                Xác nhận
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

function getActionConfig(
    action: ServiceActionType,
) {
    switch (action) {
        case "MAINTENANCE":
            return {
                title:
                    "Đưa vào maintenance",

                description:
                    "Service sẽ được đánh dấu đang bảo trì. Tùy hạ tầng, request mới có thể bị hạn chế.",
            };

        case "REMOVE_TRAFFIC":
            return {
                title:
                    "Loại khỏi traffic",

                description:
                    "Service sẽ tạm thời không nhận request mới nếu cơ chế routing hỗ trợ.",
            };

        case "RESTART":
            return {
                title:
                    "Restart service",

                description:
                    "Instance hiện tại sẽ được khởi động lại và có thể gián đoạn trong một khoảng thời gian ngắn.",
            };

        case "STOP":
            return {
                title:
                    "Dừng service",

                description:
                    "Service có thể ngừng hoàn toàn và làm ảnh hưởng các service phụ thuộc.",
            };
    }
}
