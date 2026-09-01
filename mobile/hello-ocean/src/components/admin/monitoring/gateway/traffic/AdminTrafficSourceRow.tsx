import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;
    value: string;
    percent: number;
    showDivider?: boolean;
};

export default function AdminTrafficSourceRow({
    label,
    value,
    percent,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center justify-between gap-3">
                <Text className="text-sm font-medium text-text">
                    {label}
                </Text>

                <View className="items-end">
                    <Text className="text-xs font-semibold text-text">
                        {value}
                    </Text>

                    <Text className="mt-0.5 text-[10px] text-text-secondary">
                        {percent}%
                    </Text>
                </View>
            </View>

            <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <View
                    className="h-full rounded-full bg-[#587C8D]"
                    style={{
                        width:
                            `${Math.min(
                                100,
                                Math.max(
                                    0,
                                    percent,
                                ),
                            )}%`,
                    }}
                />
            </View>
        </View>
    );
}
