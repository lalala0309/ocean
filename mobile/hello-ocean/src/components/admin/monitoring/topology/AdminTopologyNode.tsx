import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type TopologyNodeStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN"
    | "UNKNOWN";

export type TopologyNodeType =
    | "GATEWAY"
    | "SERVICE"
    | "DATABASE"
    | "CACHE"
    | "WEBSOCKET"
    | "EXTERNAL"
    | "CLIENT";

export type TopologyNodeData = {
    id: string;

    name: string;

    type:
    TopologyNodeType;

    status:
    TopologyNodeStatus;

    requestRate?: string;

    errorRate?: string;

    latency?: string;

    icon:
    LucideIcon;
};

type Props = {
    node:
    TopologyNodeData;

    compact?: boolean;

    onPress?: () => void;
};

export default function AdminTopologyNode({
    node,
    compact = false,
    onPress,
}: Props) {
    const statusConfig =
        getStatusConfig(
            node.status,
        );

    const Icon =
        node.icon;

    return (
        <Pressable
            onPress={
                onPress
            }
            disabled={
                !onPress
            }
            className={`border bg-white active:bg-cream ${compact
                ? "min-w-[132px] rounded-lg px-3 py-3"
                : "min-w-[164px] rounded-lg px-4 py-4"
                } ${statusConfig.border}`}
        >
            <View className="flex-row items-start gap-3">
                <View
                    className={`items-center justify-center rounded-md ${compact
                        ? "h-8 w-8"
                        : "h-9 w-9"
                        } ${statusConfig.iconContainer}`}
                >
                    <Icon
                        size={
                            compact
                                ? 14
                                : 16
                        }
                        color={
                            statusConfig.iconColor
                        }
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-2">
                        <Text
                            numberOfLines={
                                1
                            }
                            className={`flex-1 font-semibold text-text ${compact
                                ? "text-[11px]"
                                : "text-xs"
                                }`}
                        >
                            {
                                node.name
                            }
                        </Text>

                        <View
                            className={`mt-1 h-2 w-2 rounded-full ${statusConfig.dot}`}
                        />
                    </View>

                    <Text className="mt-1 text-[8px] font-semibold text-text-secondary">
                        {
                            node.type
                        }
                        {" · "}
                        {
                            node.status
                        }
                    </Text>
                </View>
            </View>

            {(node.requestRate ||
                node.errorRate ||
                node.latency) && (
                    <View className="mt-3 border-t border-border pt-3">
                        <View className="flex-row flex-wrap gap-x-3 gap-y-1">
                            {node.requestRate && (
                                <MetricText
                                    label="REQ"
                                    value={
                                        node.requestRate
                                    }
                                />
                            )}

                            {node.errorRate && (
                                <MetricText
                                    label="ERR"
                                    value={
                                        node.errorRate
                                    }
                                    valueClassName={
                                        node.status ===
                                            "DOWN"
                                            ? "text-danger"
                                            : node.status ===
                                                "DEGRADED"
                                                ? "text-amber-700"
                                                : "text-text"
                                    }
                                />
                            )}

                            {node.latency && (
                                <MetricText
                                    label="P95"
                                    value={
                                        node.latency
                                    }
                                />
                            )}
                        </View>
                    </View>
                )}
        </Pressable>
    );
}

function MetricText({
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
        TopologyNodeStatus,
) {
    switch (status) {
        case "UP":
            return {
                border:
                    "border-emerald-200",

                dot:
                    "bg-success",

                iconContainer:
                    "bg-emerald-50",

                iconColor:
                    "#059669",
            };

        case "DEGRADED":
            return {
                border:
                    "border-amber-200",

                dot:
                    "bg-amber-500",

                iconContainer:
                    "bg-amber-50",

                iconColor:
                    "#D97706",
            };

        case "DOWN":
            return {
                border:
                    "border-red-200",

                dot:
                    "bg-danger",

                iconContainer:
                    "bg-red-50",

                iconColor:
                    "#DC2626",
            };

        default:
            return {
                border:
                    "border-border",

                dot:
                    "bg-slate-400",

                iconContainer:
                    "bg-sky",

                iconColor:
                    "#587C8D",
            };
    }
}
