import {
    Pressable,
    Text,
} from "react-native";

type Props = {
    saving?: boolean;

    onSave: () => void;
};

export default function AdminAiModerationSavePanel({
    saving = false,
    onSave,
}: Props) {
    return (
        <Pressable
            disabled={saving}
            onPress={onSave}
            className={`h-12 items-center justify-center rounded-xl ${saving
                ? "bg-slate-300"
                : "bg-primary active:opacity-80"
                }`}
        >
            <Text className="text-sm font-semibold text-white">
                {saving
                    ? "Đang lưu..."
                    : "Lưu cấu hình"}
            </Text>
        </Pressable>
    );
}
