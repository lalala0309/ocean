import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminRedisPubSubData = {
    id: string;

    channel: string;

    description: string;

    subscribers: number;

    messageRate: string;

    messages24h: string;

    status:
    | "ACTIVE"
    | "IDLE";
};

type Props = {
    item:
    AdminRedisPubSubData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminRedisPubSubItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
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
                                {item.channel}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    item.description
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${item.status ===
                                "ACTIVE"
                                ? "bg-emerald-50"
                                : "bg-slate-100"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${item.status ===
                                    "ACTIVE"
                                    ? "text-success"
                                    : "text-slate-600"
                                    }`}
                            >
                                {item.status}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="SUBSCRIBER"
                            value={String(
                                item.subscribers,
                            )}
                        />

                        <Metric
                            label="RATE"
                            value={
                                item.messageRate
                            }
                        />

                        <Metric
                            label="24H"
                            value={
                                item.messages24h
                            }
                        />
                    </View>
                </View>

                <ChevronRight
                    size={16}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function Metric({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text className="font-medium text-text">
                {value}
            </Text>
        </Text>
    );
}
