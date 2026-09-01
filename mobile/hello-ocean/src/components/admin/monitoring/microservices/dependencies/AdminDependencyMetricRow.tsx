import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    description?: string;

    valueClassName?: string;

    showDivider?: boolean;
};

export default function AdminDependencyMetricRow({
    label,
    value,
    description,
    valueClassName = "text-text",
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

                {description && (
                    <Text className="mt-1 text-[11px] leading-4 text-text-secondary">
                        {description}
                    </Text>
                )}
            </View>

            <Text
                numberOfLines={2}
                className={`max-w-[48%] text-right text-sm font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}
