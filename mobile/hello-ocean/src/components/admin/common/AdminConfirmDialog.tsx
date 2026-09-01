import {
    AlertTriangle,
} from "lucide-react-native";
import {
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

type AdminConfirmDialogProps = {
    visible: boolean;
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function AdminConfirmDialog({
    visible,
    title = "Xác nhận",
    message,
    confirmText = "Xác nhận",
    cancelText = "Hủy",
    danger = false,
    onConfirm,
    onCancel,
}: AdminConfirmDialogProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onCancel}
        >
            <View className="flex-1 items-center justify-center bg-black/35 px-6">
                <View className="w-full max-w-md rounded-2xl bg-white p-6">
                    <View className="items-center">
                        <View
                            className={`h-16 w-16 items-center justify-center rounded-full ${danger
                                ? "bg-danger/10"
                                : "bg-sky"
                                }`}
                        >
                            <AlertTriangle
                                size={30}
                                color={
                                    danger
                                        ? "#DC2626"
                                        : "#2F416D"
                                }
                            />
                        </View>

                        <Text className="mt-5 text-xl font-black text-text">
                            {title}
                        </Text>

                        <Text className="mt-3 text-center text-sm leading-6 text-text-secondary">
                            {message}
                        </Text>
                    </View>

                    <View className="mt-7 flex-row gap-3">
                        <Pressable
                            onPress={onCancel}
                            className="flex-1 items-center rounded-xl border border-border py-3 active:bg-background"
                        >
                            <Text className="font-bold text-text">
                                {cancelText}
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={onConfirm}
                            className={`flex-1 items-center rounded-xl py-3 ${danger
                                ? "bg-danger"
                                : "bg-primary"
                                }`}
                        >
                            <Text className="font-bold text-white">
                                {confirmText}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
