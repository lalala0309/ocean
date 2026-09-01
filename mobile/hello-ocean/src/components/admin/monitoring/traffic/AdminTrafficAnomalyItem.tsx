import {
    Activity,
    TriangleAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type TrafficAnomalyLevel =
    | "WARNING"
    | "CRITICAL";

type Props = {
    title: string;

    description: string;

    time: string;

    level:
    TrafficAnomalyLevel;

    onPress?: () => void;
};

export default function AdminTrafficAnomalyItem({
    title,
    description,
    time,
    level,
    onPress,
}: Props) {
    const critical =
        level ===
        "CRITICAL";

    const Icon =
        critical
            ? TriangleAlert
            : Activity;

    return (
        <Pressable
            onPress={
                onPress
            }
            disabled={
                !onPress
            }
            className="flex-row items-start gap-3 border-b border-border px-4 py-4 active:bg-cream"
        >
            <View
                className={`h-9 w-9 items-center justify-center rounded-md ${critical
                    ? "bg-red-50"
                    : "bg-[#587C8D]/10"
                    }`}
            >
                <Icon
                    size={16}
                    color={
                        critical
                            ? "#DC2626"
                            : "#587C8D"
                    }
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-start justify-between gap-3">
                    <Text className="flex-1 text-xs font-semibold text-text">
                        {title}
                    </Text>

                    <Text className="text-[9px] text-text-secondary">
                        {time}
                    </Text>
                </View>

                <Text className="mt-1.5 text-[10px] leading-4 text-text-secondary">
                    {description}
                </Text>
            </View>
        </Pressable>
    );
}
