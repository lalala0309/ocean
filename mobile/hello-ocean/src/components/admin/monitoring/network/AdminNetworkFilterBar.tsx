import {
    Pressable,
    Text,
    View,
} from "react-native";

export type NetworkProtocolFilter =
    | "ALL"
    | "TCP"
    | "HTTP"
    | "HTTPS"
    | "WEBSOCKET";

export type NetworkStatusFilter =
    | "ALL"
    | "HEALTHY"
    | "DEGRADED"
    | "DOWN";

export type NetworkTimeRange =
    | "1H"
    | "24H"
    | "7D";

type Props = {
    protocol:
    NetworkProtocolFilter;

    onProtocolChange: (
        value:
            NetworkProtocolFilter,
    ) => void;

    status:
    NetworkStatusFilter;

    onStatusChange: (
        value:
            NetworkStatusFilter,
    ) => void;

    timeRange:
    NetworkTimeRange;

    onTimeRangeChange: (
        value:
            NetworkTimeRange,
    ) => void;
};

export default function AdminNetworkFilterBar({
    protocol,
    onProtocolChange,
    status,
    onStatusChange,
    timeRange,
    onTimeRangeChange,
}: Props) {
    return (
        <View className="gap-4">
            <FilterGroup
                title="Protocol"
                value={protocol}
                onChange={
                    onProtocolChange
                }
                items={[
                    {
                        label:
                            "Tất cả",
                        value:
                            "ALL",
                    },
                    {
                        label:
                            "TCP",
                        value:
                            "TCP",
                    },
                    {
                        label:
                            "HTTP",
                        value:
                            "HTTP",
                    },
                    {
                        label:
                            "HTTPS",
                        value:
                            "HTTPS",
                    },
                    {
                        label:
                            "WebSocket",
                        value:
                            "WEBSOCKET",
                    },
                ]}
            />

            <FilterGroup
                title="Trạng thái"
                value={status}
                onChange={
                    onStatusChange
                }
                items={[
                    {
                        label:
                            "Tất cả",
                        value:
                            "ALL",
                    },
                    {
                        label:
                            "Healthy",
                        value:
                            "HEALTHY",
                    },
                    {
                        label:
                            "Degraded",
                        value:
                            "DEGRADED",
                    },
                    {
                        label:
                            "Down",
                        value:
                            "DOWN",
                    },
                ]}
            />

            <FilterGroup
                title="Thời gian"
                value={timeRange}
                onChange={
                    onTimeRangeChange
                }
                items={[
                    {
                        label:
                            "1 giờ",
                        value:
                            "1H",
                    },
                    {
                        label:
                            "24 giờ",
                        value:
                            "24H",
                    },
                    {
                        label:
                            "7 ngày",
                        value:
                            "7D",
                    },
                ]}
            />
        </View>
    );
}

function FilterGroup<
    T extends string,
>({
    title,
    value,
    items,
    onChange,
}: {
    title: string;

    value: T;

    items: {
        label: string;
        value: T;
    }[];

    onChange: (
        value: T,
    ) => void;
}) {
    return (
        <View>
            <Text className="mb-2 text-[10px] font-medium uppercase tracking-wide text-text-secondary">
                {title}
            </Text>

            <View className="flex-row flex-wrap gap-2">
                {items.map(
                    (item) => {
                        const active =
                            item.value ===
                            value;

                        return (
                            <Pressable
                                key={
                                    item.value
                                }
                                onPress={() => {
                                    onChange(
                                        item.value,
                                    );
                                }}
                                className={`rounded-md border px-3 py-2 ${active
                                    ? "border-[#587C8D] bg-[#587C8D]"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-[10px] font-medium ${active
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {
                                        item.label
                                    }
                                </Text>
                            </Pressable>
                        );
                    },
                )}
            </View>
        </View>
    );
}
