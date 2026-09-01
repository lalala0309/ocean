import {
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    saving?: boolean;
    hasChanges?: boolean;
    onCancel?: () => void;
    onSave: () => void;
};

export default function AdminConfigSavePanel({
    saving = false,
    hasChanges = true,
    onCancel,
    onSave,
}: Props) {
    return (
        <View className="flex-row gap-3">
            {onCancel ? (
                <Pressable
                    disabled={saving}
                    onPress={onCancel}
                    className="h-12 flex-1 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                >
                    <Text className="text-sm font-medium text-text-secondary">
                        Hủy
                    </Text>
                </Pressable>
            ) : null}

            <Pressable
                disabled={
                    saving ||
                    !hasChanges
                }
                onPress={onSave}
                className={`h-12 flex-[1.4] items-center justify-center rounded-xl ${saving ||
                    !hasChanges
                    ? "bg-slate-300"
                    : "bg-primary active:opacity-80"
                    }`}
            >
                <Text className="text-sm font-semibold text-white">
                    {saving
                        ? "Đang lưu..."
                        : "Lưu thay đổi"}
                </Text>
            </Pressable>
        </View>
    );
}
