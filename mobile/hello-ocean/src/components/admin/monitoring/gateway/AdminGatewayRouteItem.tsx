import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type GatewayRouteStatus =
    | "HEALTHY"
    | "DEGRADED"
    | "DOWN"
    | "UNKNOWN";

export type GatewayRouteItemData = {
    id: string;

    path: string;

    targetService: string;

    status: GatewayRouteStatus;

    requestsPerMinute: string;

    errorRate: string;

    p95: string;
};

type Props = {
    route: GatewayRouteItemData;

    onPress?: () => void;
};

export default function AdminGatewayRouteItem({
    route,
    onPress,
}: Props) {
    console.log(
        "GATEWAY ROUTE STATUS:",
        route.id,
        route.status,
    );

    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center gap-3 border-b border-border px-4 py-4 active:bg-cream"
        >
            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <Text
                        numberOfLines={1}
                        className="flex-1 text-sm font-semibold text-text"
                    >
                        {route.id}
                    </Text>

                    <RouteStatusBadge
                        status={
                            route.status
                        }
                    />
                </View>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-[11px] text-[#587C8D]"
                >
                    {route.path}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-[11px] text-text-secondary"
                >
                    →{" "}
                    {
                        route.targetService
                    }
                </Text>

                <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                    <Text className="text-[10px] text-text-secondary">
                        {
                            route.requestsPerMinute
                        }{" "}
                        req/phút
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        Lỗi{" "}
                        {
                            route.errorRate
                        }
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        p95{" "}
                        {
                            route.p95
                        }
                    </Text>
                </View>
            </View>

            <ChevronRight
                size={17}
                color="#64748B"
            />
        </Pressable>
    );
}

function RouteStatusBadge({
    status,
}: {
    status: GatewayRouteStatus;
}) {
    const configs = {
        HEALTHY: {
            label: "HEALTHY",
            container:
                "bg-emerald-50",
            text:
                "text-success",
        },

        DEGRADED: {
            label: "DEGRADED",
            container:
                "bg-[#587C8D]/10",
            text:
                "text-[#587C8D]",
        },

        DOWN: {
            label: "DOWN",
            container:
                "bg-red-50",
            text:
                "text-danger",
        },

        UNKNOWN: {
            label: "UNKNOWN",
            container:
                "bg-slate-100",
            text:
                "text-slate-600",
        },
    } as const;

    const config =
        configs[status] ??
        configs.UNKNOWN;

    return (
        <View
            className={`rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-bold ${config.text}`}
            >
                {
                    config.label
                }
            </Text>
        </View>
    );
}
