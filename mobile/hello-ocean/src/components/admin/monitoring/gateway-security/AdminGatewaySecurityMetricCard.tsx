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

export default function AdminGatewaySecurityMetricCard({
    title,
    value,
    note,
    icon: Icon,
    valueClassName = "text-text",
}: Props) {
    return (
        <View className="flex-1 rounded-lg border border-border bg-white p-3.5">
            <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1">
                    <Text className="text-[9px] font-medium uppercase tracking-wide text-text-secondary">
                        {title}
                    </Text>

                    <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        className={`mt-2 text-lg font-semibold ${valueClassName}`}
                    >
                        {value}
                    </Text>

                    {note && (
                        <Text className="mt-1 text-[9px] text-text-secondary">
                            {note}
                        </Text>
                    )}
                </View>

                {Icon && (
                    <View className="h-8 w-8 items-center justify-center rounded-md bg-sky">
                        <Icon
                            size={15}
                            color="#587C8D"
                        />
                    </View>
                )}
            </View>
        </View>
    );
}
