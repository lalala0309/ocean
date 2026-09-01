import {
    Text,
    View,
} from "react-native";

export type AdminGatewayRateLimitData = {
    id: string;

    route: string;

    method: string;

    requests: number;

    limit: number;

    blocked: number;

    usagePercent: number;

    status:
    | "NORMAL"
    | "WARNING"
    | "EXCEEDED";
};

type Props = {
    item:
    AdminGatewayRateLimitData;

    showDivider?: boolean;
};

export default function AdminGatewayRateLimitItem({
    item,
    showDivider = true,
}: Props) {
    const config =
        getStatusConfig(
            item.status,
        );

    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-xs font-medium text-text"
                    >
                        {item.method} {item.route}
                    </Text>

                    <View className="mt-3 flex-row gap-4">
                        <Metric
                            label="REQUEST"
                            value={String(
                                item.requests,
                            )}
                        />

                        <Metric
                            label="LIMIT"
                            value={String(
                                item.limit,
                            )}
                        />

                        <Metric
                            label="BLOCKED"
                            value={String(
                                item.blocked,
                            )}
                        />
                    </View>

                    <View className="mt-3">
                        <View className="mb-1.5 flex-row justify-between">
                            <Text className="text-[8px] text-text-secondary">
                                Rate usage
                            </Text>

                            <Text
                                className={`text-[9px] font-medium ${config.text}`}
                            >
                                {item.usagePercent}%
                            </Text>
                        </View>

                        <View className="h-1.5 overflow-hidden rounded-full bg-sky">
                            <View
                                className={`h-full rounded-full ${config.bar}`}
                                style={{
                                    width: `${Math.min(
                                        item.usagePercent,
                                        100,
                                    )}%`,
                                }}
                            />
                        </View>
                    </View>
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
        </View>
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
        AdminGatewayRateLimitData["status"],
) {
    if (
        status ===
        "EXCEEDED"
    ) {
        return {
            container:
                "bg-red-50",
            text:
                "text-danger",
            bar:
                "bg-danger",
        };
    }

    if (
        status ===
        "WARNING"
    ) {
        return {
            container:
                "bg-amber-50",
            text:
                "text-amber-700",
            bar:
                "bg-amber-500",
        };
    }

    return {
        container:
            "bg-emerald-50",
        text:
            "text-success",
        bar:
            "bg-[#587C8D]",
    };
}
