import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type TrafficApiItemData = {
    id: string;

    method:
    | "GET"
    | "POST"
    | "PUT"
    | "DELETE";

    endpoint: string;

    service: string;

    requests: string;

    avgLatency: string;

    p95: string;

    errorRate: string;
};

type Props = {
    item: TrafficApiItemData;

    rank?: number;

    onPress?: () => void;
};

export default function AdminTrafficApiItem({
    item,
    rank,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center gap-3 border-b border-border px-4 py-4 active:bg-cream"
        >
            {rank !==
                undefined && (
                    <View className="w-6">
                        <Text className="text-xs font-bold text-text-secondary">
                            #{rank}
                        </Text>
                    </View>
                )}

            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <MethodBadge
                        method={
                            item.method
                        }
                    />

                    <Text
                        numberOfLines={1}
                        className="flex-1 text-xs font-semibold text-text"
                    >
                        {
                            item.endpoint
                        }
                    </Text>
                </View>

                <Text className="mt-2 text-[10px] text-[#587C8D]">
                    {
                        item.service
                    }
                </Text>

                <View className="mt-2 flex-row flex-wrap gap-x-3 gap-y-1">
                    <Text className="text-[10px] text-text-secondary">
                        {
                            item.requests
                        }{" "}
                        requests
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        Avg{" "}
                        {
                            item.avgLatency
                        }
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        p95{" "}
                        {
                            item.p95
                        }
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        Lỗi{" "}
                        {
                            item.errorRate
                        }
                    </Text>
                </View>
            </View>

            <ChevronRight
                size={16}
                color="#94A3B8"
            />
        </Pressable>
    );
}

function MethodBadge({
    method,
}: {
    method:
    TrafficApiItemData["method"];
}) {
    return (
        <View className="rounded bg-sky px-1.5 py-1">
            <Text className="text-[8px] font-bold text-primary">
                {method}
            </Text>
        </View>
    );
}
