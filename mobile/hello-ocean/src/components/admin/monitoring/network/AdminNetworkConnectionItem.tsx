import {
    ChevronRight,
    Network,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type NetworkConnectionStatus =
    | "ESTABLISHED"
    | "DEGRADED"
    | "DOWN";

export type NetworkProtocol =
    | "TCP"
    | "HTTP"
    | "HTTPS"
    | "WEBSOCKET";

export type AdminNetworkConnectionData = {
    id: string;

    source: string;

    destination: string;

    sourceAddress: string;

    destinationAddress: string;

    protocol:
    NetworkProtocol;

    status:
    NetworkConnectionStatus;

    latency: string;

    packetLoss: string;

    timeoutCount: number;

    resetCount: number;
};

type Props = {
    item:
    AdminNetworkConnectionData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminNetworkConnectionItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const config =
        getStatusConfig(
            item.status,
        );

    return (
        <Pressable
            onPress={onPress}
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                    <Network
                        size={16}
                        color="#587C8D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.source}
                            </Text>

                            <Text className="my-1 text-[9px] text-[#587C8D]">
                                ↓
                            </Text>

                            <Text className="text-xs font-medium text-text">
                                {item.destination}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {item.status}
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {item.protocol}
                        {" · "}
                        {item.sourceAddress}
                        {" → "}
                        {item.destinationAddress}
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="LATENCY"
                            value={item.latency}
                        />

                        <Metric
                            label="LOSS"
                            value={item.packetLoss}
                        />

                        <Metric
                            label="TIMEOUT"
                            value={String(
                                item.timeoutCount,
                            )}
                        />

                        <Metric
                            label="RESET"
                            value={String(
                                item.resetCount,
                            )}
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

function getStatusConfig(
    status:
        NetworkConnectionStatus,
) {
    if (
        status ===
        "ESTABLISHED"
    ) {
        return {
            container:
                "bg-emerald-50",

            text:
                "text-success",
        };
    }

    if (
        status ===
        "DEGRADED"
    ) {
        return {
            container:
                "bg-amber-50",

            text:
                "text-amber-700",
        };
    }

    return {
        container:
            "bg-red-50",

        text:
            "text-danger",
    };
}
