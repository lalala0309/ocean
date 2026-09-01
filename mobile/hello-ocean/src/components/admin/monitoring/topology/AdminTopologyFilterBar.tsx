import {
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type TopologyEnvironment =
    | "PROD"
    | "DEV"
    | "ALL";

export type TopologyTimeRange =
    | "1H"
    | "24H"
    | "7D";

export type TopologyCommunicationType =
    | "ALL"
    | "HTTP"
    | "WEBSOCKET"
    | "REDIS"
    | "DATABASE"
    | "EXTERNAL";

type Props = {
    environment:
    TopologyEnvironment;

    onEnvironmentChange: (
        value:
            TopologyEnvironment,
    ) => void;

    timeRange:
    TopologyTimeRange;

    onTimeRangeChange: (
        value:
            TopologyTimeRange,
    ) => void;

    communicationType:
    TopologyCommunicationType;

    onCommunicationTypeChange: (
        value:
            TopologyCommunicationType,
    ) => void;

    onOpenAdvancedFilters?: () => void;
};

const ENVIRONMENTS: {
    label: string;

    value:
    TopologyEnvironment;
}[] = [
        {
            label:
                "Prod",
            value:
                "PROD",
        },
        {
            label:
                "Dev",
            value:
                "DEV",
        },
        {
            label:
                "Tất cả",
            value:
                "ALL",
        },
    ];

const TIME_RANGES: {
    label: string;

    value:
    TopologyTimeRange;
}[] = [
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
    ];

const COMMUNICATION_TYPES: {
    label: string;

    value:
    TopologyCommunicationType;
}[] = [
        {
            label:
                "Tất cả",
            value:
                "ALL",
        },
        {
            label:
                "HTTP",
            value:
                "HTTP",
        },
        {
            label:
                "WebSocket",
            value:
                "WEBSOCKET",
        },
        {
            label:
                "Redis",
            value:
                "REDIS",
        },
        {
            label:
                "Database",
            value:
                "DATABASE",
        },
        {
            label:
                "External",
            value:
                "EXTERNAL",
        },
    ];

export default function AdminTopologyFilterBar({
    environment,
    onEnvironmentChange,
    timeRange,
    onTimeRangeChange,
    communicationType,
    onCommunicationTypeChange,
    onOpenAdvancedFilters,
}: Props) {
    return (
        <View className="gap-4">
            <FilterGroup
                title="Môi trường"
            >
                {ENVIRONMENTS.map(
                    (item) => (
                        <FilterButton
                            key={
                                item.value
                            }
                            label={
                                item.label
                            }
                            active={
                                environment ===
                                item.value
                            }
                            onPress={() => {
                                onEnvironmentChange(
                                    item.value,
                                );
                            }}
                        />
                    ),
                )}
            </FilterGroup>

            <FilterGroup
                title="Khoảng thời gian"
            >
                {TIME_RANGES.map(
                    (item) => (
                        <FilterButton
                            key={
                                item.value
                            }
                            label={
                                item.label
                            }
                            active={
                                timeRange ===
                                item.value
                            }
                            onPress={() => {
                                onTimeRangeChange(
                                    item.value,
                                );
                            }}
                        />
                    ),
                )}
            </FilterGroup>

            <FilterGroup
                title="Loại giao tiếp"
            >
                {COMMUNICATION_TYPES.map(
                    (item) => (
                        <FilterButton
                            key={
                                item.value
                            }
                            label={
                                item.label
                            }
                            active={
                                communicationType ===
                                item.value
                            }
                            onPress={() => {
                                onCommunicationTypeChange(
                                    item.value,
                                );
                            }}
                        />
                    ),
                )}
            </FilterGroup>

            {onOpenAdvancedFilters && (
                <Pressable
                    onPress={
                        onOpenAdvancedFilters
                    }
                    className="flex-row items-center justify-center gap-2 rounded-lg border border-border bg-white py-3 active:bg-cream"
                >
                    <SlidersHorizontal
                        size={15}
                        color="#587C8D"
                    />

                    <Text className="text-xs font-semibold text-[#587C8D]">
                        Bộ lọc nâng cao
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

function FilterGroup({
    title,
    children,
}: {
    title: string;

    children:
    React.ReactNode;
}) {
    return (
        <View>
            <Text className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
                {title}
            </Text>

            <View className="flex-row flex-wrap gap-2">
                {children}
            </View>
        </View>
    );
}

function FilterButton({
    label,
    active,
    onPress,
}: {
    label: string;

    active: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`rounded-md border px-3 py-2 ${active
                ? "border-[#587C8D] bg-[#587C8D]"
                : "border-border bg-white"
                }`}
        >
            <Text
                className={`text-[10px] font-semibold ${active
                    ? "text-white"
                    : "text-text-secondary"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}
