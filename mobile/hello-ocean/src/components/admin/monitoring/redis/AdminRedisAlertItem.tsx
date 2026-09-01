import {
    Text,
    View,
} from "react-native";

export type RedisAlertSeverity =
    | "INFO"
    | "WARNING"
    | "CRITICAL";

export type AdminRedisAlertData = {
    id: string;

    title: string;

    description: string;

    metric: string;

    currentValue: string;

    threshold: string;

    severity:
    RedisAlertSeverity;

    occurredAt: string;
};

type Props = {
    item:
    AdminRedisAlertData;

    showDivider?: boolean;
};

export default function AdminRedisAlertItem({
    item,
    showDivider = true,
}: Props) {
    const config =
        getSeverityConfig(
            item.severity,
        );

    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.title}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.metric}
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
                        {
                            item.description
                        }
                    </Text>

                    <View className="mt-3 flex-row gap-4">
                        <Text className="text-[8px] text-text-secondary">
                            Current{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.currentValue
                                }
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            Threshold{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.threshold
                                }
                            </Text>
                        </Text>
                    </View>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {
                            item.occurredAt
                        }
                    </Text>
                </View>
            </View>
        </View>
    );
}

function getSeverityConfig(
    severity:
        RedisAlertSeverity,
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
        };
    }

    return {
        container:
            "bg-sky",

        text:
            "text-[#587C8D]",
    };
}
