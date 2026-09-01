import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

type AdminStatCardProps = {
    title: string;
    value: string;
    change?: string;
    icon: LucideIcon;
};

export default function AdminStatCard({
    title,
    value,
    change,
    icon: Icon,
}: AdminStatCardProps) {
    return (
        <View className="w-[48%] rounded-3xl border border-border bg-white p-4">
            <View className="mb-4 h-11 w-11 items-center justify-center rounded-2xl bg-sky">
                <Icon
                    size={22}
                    color="#2F416D"
                />
            </View>

            <Text className="text-sm text-text-secondary">
                {title}
            </Text>

            <Text className="mt-1 text-2xl font-bold text-text">
                {value}
            </Text>

            {change && (
                <Text className="mt-2 text-xs font-semibold text-success">
                    {change}
                </Text>
            )}
        </View>
    );
}
