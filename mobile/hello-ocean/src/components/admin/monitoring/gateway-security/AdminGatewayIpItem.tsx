import {
    Text,
    View,
} from "react-native";

export type GatewayIpRisk =
    | "NORMAL"
    | "SUSPICIOUS"
    | "BLOCKED";

export type AdminGatewayIpData = {
    id: string;

    ip: string;

    requestCount: string;

    blockedCount: number;

    failedAuth: number;

    rateLimitHits: number;

    risk:
    GatewayIpRisk;

    lastSeen: string;
};

type Props = {
    item:
    AdminGatewayIpData;

    showDivider?: boolean;
};

export default function AdminGatewayIpItem({
    item,
    showDivider = true,
}: Props) {
    const config =
        getRiskConfig(
            item.risk,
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
                        selectable
                        className="text-xs font-medium text-text"
                    >
                        {item.ip}
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="REQUEST"
                            value={
                                item.requestCount
                            }
                        />

                        <Metric
                            label="BLOCKED"
                            value={String(
                                item.blockedCount,
                            )}
                        />

                        <Metric
                            label="AUTH FAIL"
                            value={String(
                                item.failedAuth,
                            )}
                        />

                        <Metric
                            label="RATE LIMIT"
                            value={String(
                                item.rateLimitHits,
                            )}
                        />
                    </View>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        Last seen · {item.lastSeen}
                    </Text>
                </View>

                <View
                    className={`rounded-md px-2 py-1 ${config.container}`}
                >
                    <Text
                        className={`text-[8px] font-medium ${config.text}`}
                    >
                        {item.risk}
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

function getRiskConfig(
    risk:
        GatewayIpRisk,
) {
    if (
        risk ===
        "BLOCKED"
    ) {
        return {
            container:
                "bg-red-50",
            text:
                "text-danger",
        };
    }

    if (
        risk ===
        "SUSPICIOUS"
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
            "bg-emerald-50",
        text:
            "text-success",
    };
}
