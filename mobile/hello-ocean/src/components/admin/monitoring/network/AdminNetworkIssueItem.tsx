import {
    ChevronRight,
    TriangleAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type NetworkIssueSeverity =
    | "INFO"
    | "WARNING"
    | "CRITICAL";

export type NetworkIssueType =
    | "CONNECTION_REFUSED"
    | "TIMEOUT"
    | "DNS_FAILURE"
    | "TCP_RESET"
    | "PACKET_LOSS"
    | "WEBSOCKET_DISCONNECT";

export type AdminNetworkIssueData = {
    id: string;

    title: string;

    description: string;

    type:
    NetworkIssueType;

    severity:
    NetworkIssueSeverity;

    source?: string;

    destination?: string;

    occurredAt: string;
};

type Props = {
    item:
    AdminNetworkIssueData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminNetworkIssueItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const config =
        getSeverityConfig(
            item.severity,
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
                <View
                    className={`h-9 w-9 items-center justify-center rounded-md ${config.iconContainer}`}
                >
                    <TriangleAlert
                        size={16}
                        color={
                            config.iconColor
                        }
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.title}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.type}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {
                                    item.severity
                                }
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                        {item.description}
                    </Text>

                    {(item.source ||
                        item.destination) && (
                            <Text className="mt-2 text-[9px] text-[#587C8D]">
                                {item.source ?? "-"}
                                {" → "}
                                {item.destination ??
                                    "-"}
                            </Text>
                        )}

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {item.occurredAt}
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

function getSeverityConfig(
    severity:
        NetworkIssueSeverity,
) {
    if (
        severity ===
        "CRITICAL"
    ) {
        return {
            container:
                "bg-red-50",

            text:
                "text-danger",

            iconContainer:
                "bg-red-50",

            iconColor:
                "#DC2626",
        };
    }

    if (
        severity ===
        "WARNING"
    ) {
        return {
            container:
                "bg-amber-50",

            text:
                "text-amber-700",

            iconContainer:
                "bg-amber-50",

            iconColor:
                "#D97706",
        };
    }

    return {
        container:
            "bg-sky",

        text:
            "text-[#587C8D]",

        iconContainer:
            "bg-sky",

        iconColor:
            "#587C8D",
    };
}
