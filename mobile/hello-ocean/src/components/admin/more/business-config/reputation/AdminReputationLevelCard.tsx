import {
    Text,
    View,
} from "react-native";

type Props = {
    title: string;
    range: string;
    description: string;
    warning?: boolean;
};

export default function AdminReputationLevelCard({
    title,
    range,
    description,
    warning = false,
}: Props) {
    return (
        <View
            className={`rounded-xl border p-3.5 ${warning
                ? "border-amber-200 bg-amber-50"
                : "border-border bg-white"
                }`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <Text className="text-sm font-medium text-text">
                    {title}
                </Text>

                <Text
                    className={`text-xs font-semibold ${warning
                        ? "text-amber-700"
                        : "text-primary"
                        }`}
                >
                    {range}
                </Text>
            </View>

            <Text className="mt-1.5 text-[10px] leading-4 text-text-secondary">
                {description}
            </Text>
        </View>
    );
}
