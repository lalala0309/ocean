import {
    Pressable,
    Text,
    View,
} from "react-native";

export type TopologyConnectionStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

export type TopologyConnectionData = {
    id: string;

    source: string;

    destination: string;

    protocol: string;

    requestRate: string;

    errorRate: string;

    latency: string;

    status:
    TopologyConnectionStatus;
};

type Props = {
    connection:
    TopologyConnectionData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminTopologyConnectionItem({
    connection,
    showDivider = true,
    onPress,
}: Props) {
    const config =
        getStatusConfig(
            connection.status,
        );

    return (
        <Pressable
            onPress={
                onPress
            }
            disabled={
                !onPress
            }
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-xs font-semibold text-text">
                        {
                            connection.source
                        }
                    </Text>

                    <View className="mt-1 flex-row items-center gap-1">
                        <Text className="text-[9px] text-[#587C8D]">
                            ↓
                        </Text>

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-[10px] font-medium text-[#587C8D]"
                        >
                            {
                                connection.destination
                            }
                        </Text>
                    </View>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {
                            connection.protocol
                        }
                        {" · "}
                        {
                            connection.requestRate
                        }
                    </Text>
                </View>

                <View
                    className={`rounded-md px-2 py-1 ${config.container}`}
                >
                    <Text
                        className={`text-[8px] font-bold ${config.text}`}
                    >
                        {
                            connection.status
                        }
                    </Text>
                </View>
            </View>

            <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                <ConnectionMetric
                    label="ERR"
                    value={
                        connection.errorRate
                    }
                    valueClassName={
                        connection.status ===
                            "DOWN"
                            ? "text-danger"
                            : connection.status ===
                                "DEGRADED"
                                ? "text-amber-700"
                                : "text-text"
                    }
                />

                <ConnectionMetric
                    label="P95"
                    value={
                        connection.latency
                    }
                />

                <ConnectionMetric
                    label="RATE"
                    value={
                        connection.requestRate
                    }
                />
            </View>
        </Pressable>
    );
}

function ConnectionMetric({
    label,
    value,
    valueClassName = "text-text",
}: {
    label: string;

    value: string;

    valueClassName?: string;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text
                className={`font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </Text>
    );
}

function getStatusConfig(
    status:
        TopologyConnectionStatus,
) {
    switch (status) {
        case "UP":
            return {
                container:
                    "bg-emerald-50",

                text:
                    "text-success",
            };

        case "DEGRADED":
            return {
                container:
                    "bg-amber-50",

                text:
                    "text-amber-700",
            };

        case "DOWN":
            return {
                container:
                    "bg-red-50",

                text:
                    "text-danger",
            };
    }
}
