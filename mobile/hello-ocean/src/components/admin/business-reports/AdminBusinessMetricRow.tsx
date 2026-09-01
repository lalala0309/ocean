import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    description?: string;

    showDivider?: boolean;
};

export default function AdminBusinessMetricRow({
    label,
    value,
    description,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`flex-row items-center justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-sm font-bold text-text">
                    {label}
                </Text>

                {description && (
                    <Text className="mt-1 text-xs leading-5 text-text-secondary">
                        {
                            description
                        }
                    </Text>
                )}
            </View>

            <Text className="text-base font-black text-primary">
                {value}
            </Text>
        </View>
    );
}
