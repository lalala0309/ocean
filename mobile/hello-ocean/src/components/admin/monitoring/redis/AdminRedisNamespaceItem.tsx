import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type RedisNamespaceStatus =
    | "NORMAL"
    | "WARNING";

export type AdminRedisNamespaceData = {
    id: string;

    name: string;

    description: string;

    keyCount: number;

    memory: string;

    avgTtl: string;

    expiredKeys: number;

    evictedKeys: number;

    status:
    RedisNamespaceStatus;
};

type Props = {
    item:
    AdminRedisNamespaceData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminRedisNamespaceItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const warning =
        item.status ===
        "WARNING";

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
                                {item.name}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.description}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${warning
                                ? "bg-amber-50"
                                : "bg-emerald-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${warning
                                    ? "text-amber-700"
                                    : "text-success"
                                    }`}
                            >
                                {item.status}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="KEY"
                            value={String(
                                item.keyCount,
                            )}
                        />

                        <Metric
                            label="MEMORY"
                            value={item.memory}
                        />

                        <Metric
                            label="AVG TTL"
                            value={item.avgTtl}
                        />
                    </View>

                    <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="EXPIRED"
                            value={String(
                                item.expiredKeys,
                            )}
                        />

                        <Metric
                            label="EVICTED"
                            value={String(
                                item.evictedKeys,
                            )}
                            warning={
                                item.evictedKeys >
                                0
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
    warning = false,
}: {
    label: string;
    value: string;
    warning?: boolean;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text
                className={`font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </Text>
    );
}
