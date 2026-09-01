import {
    EyeOff,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    sensitive?: boolean;

    showDivider?: boolean;
};

export default function AdminRuntimeConfigItem({
    label,
    value,
    sensitive = false,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`flex-row items-start justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-xs font-medium text-text-secondary">
                    {label}
                </Text>
            </View>

            <View className="max-w-[62%] items-end">
                <View className="flex-row items-center gap-1.5">
                    {sensitive && (
                        <EyeOff
                            size={13}
                            color="#64748B"
                        />
                    )}

                    <Text
                        numberOfLines={2}
                        className={`text-right text-sm font-semibold ${sensitive
                            ? "text-text-secondary"
                            : "text-text"
                            }`}
                    >
                        {sensitive
                            ? "••••••••"
                            : value}
                    </Text>
                </View>

                {sensitive && (
                    <Text className="mt-1 text-[10px] text-text-secondary">
                        Đã ẩn giá trị nhạy cảm
                    </Text>
                )}
            </View>
        </View>
    );
}
