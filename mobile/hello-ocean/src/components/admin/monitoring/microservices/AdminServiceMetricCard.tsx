import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

type Props = {
    title: string;

    value: string;

    note?: string;

    icon?: LucideIcon;

    valueClassName?: string;
};

export default function AdminServiceMetricCard({
    title,
    value,
    note,
    icon: Icon,
    valueClassName = "text-text",
}: Props) {
    return (
        <View className="flex-1 rounded-xl border border-border bg-white p-4">
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-xs font-medium text-text-secondary">
                        {title}
                    </Text>

                    <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        className={`mt-1.5 text-lg font-bold ${valueClassName}`}
                    >
                        {value}
                    </Text>
                </View>

                {Icon && (
                    <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                        <Icon
                            size={16}
                            color="#587C8D"
                            strokeWidth={2}
                        />
                    </View>
                )}
            </View>

            {note && (
                <Text className="mt-2 text-[11px] leading-4 text-text-secondary">
                    {note}
                </Text>
            )}
        </View>
    );
}
