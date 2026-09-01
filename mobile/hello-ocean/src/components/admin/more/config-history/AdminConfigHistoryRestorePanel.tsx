import {
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    disabled?: boolean;

    onRestore: () => void;
};

export default function AdminConfigHistoryRestorePanel({
    disabled = false,
    onRestore,
}: Props) {
    return (
        <View className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <Text className="text-sm font-medium text-amber-800">
                Khôi phục cấu hình
            </Text>

            <Text className="mt-1.5 text-[10px] leading-5 text-amber-700">
                Hệ thống sẽ tạo một phiên bản cấu hình mới dựa trên phiên bản này, thay vì xóa lịch sử hiện có.
            </Text>

            <Pressable
                disabled={disabled}
                onPress={onRestore}
                className={`mt-4 items-center rounded-xl px-4 py-3 ${disabled
                    ? "bg-slate-300"
                    : "bg-primary active:opacity-80"
                    }`}
            >
                <Text className="text-sm font-semibold text-white">
                    Khôi phục phiên bản này
                </Text>
            </Pressable>
        </View>
    );
}
