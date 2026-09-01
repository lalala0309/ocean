import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminRedisSlowCommandData = {
    id: string;

    command: string;

    namespace?: string;

    duration: string;

    threshold: string;

    occurredAt: string;

    count: number;

    severity:
    | "WARNING"
    | "CRITICAL";
};

type Props = {
    item:
    AdminRedisSlowCommandData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminRedisSlowCommandItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const critical =
        item.severity ===
        "CRITICAL";

    return (
        <Pressable
            onPress={onPress}
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.command}
                            </Text>

                            {item.namespace && (
                                <Text className="mt-1 text-[9px] text-text-secondary">
                                    {
                                        item.namespace
                                    }
                                </Text>
                            )}
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${critical
                                ? "bg-red-50"
                                : "bg-amber-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${critical
                                    ? "text-danger"
                                    : "text-amber-700"
                                    }`}
                            >
                                {item.duration}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Text className="text-[8px] text-text-secondary">
                            Threshold{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.threshold
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            Count{" "}
                            <Text className="font-medium text-text">
                                {item.count}
                            </Text>
                        </Text>
                    </View>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {
                            item.occurredAt
                        }
                    </Text>
                </View>

                <ChevronRight
                    size={16}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}
