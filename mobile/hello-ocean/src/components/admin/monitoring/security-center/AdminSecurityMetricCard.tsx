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

export default function AdminSecurityMetricCard({
    title,
    value,
    note,
    icon: Icon,
    valueClassName = "text-text",
}: Props) {
    return (
        <View className="flex-1 rounded-2xl border border-border bg-white p-4">
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-xs font-medium text-text-secondary">
                        {title}
                    </Text>

                    <Text
                        className={`mt-2 text-xl font-semibold ${valueClassName}`}
                    >
                        {value}
                    </Text>

                    {note ? (
                        <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                            {note}
                        </Text>
                    ) : null}
                </View>

                {Icon ? (
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky">
                        <Icon
                            size={17}
                            color="#2F416D"
                        />
                    </View>
                ) : null}
            </View>
        </View>
    );
}
