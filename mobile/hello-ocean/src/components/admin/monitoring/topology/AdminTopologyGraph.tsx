import {
    Boxes,
    Cloud,
    Database,
    Globe2,
    Server,
    Smartphone,
    Zap,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

import AdminTopologyNode, {
    type TopologyNodeData,
} from "./AdminTopologyNode";

type Props = {
    onPressNode?: (
        node:
            TopologyNodeData,
    ) => void;
};

const CLIENT_NODE: TopologyNodeData = {
    id:
        "client-mobile",

    name:
        "Ocean Mobile",

    type:
        "CLIENT",

    status:
        "UP",

    requestRate:
        "520 req/s",

    icon:
        Smartphone,
};

const GATEWAY_NODE: TopologyNodeData = {
    id:
        "api-gateway",

    name:
        "API-GATEWAY",

    type:
        "GATEWAY",

    status:
        "UP",

    requestRate:
        "892 req/s",

    errorRate:
        "1,4%",

    latency:
        "318 ms",

    icon:
        Zap,
};

const MAIN_SERVICES: TopologyNodeData[] = [
    {
        id:
            "auth-service",

        name:
            "AUTH-SERVICE",

        type:
            "SERVICE",

        status:
            "UP",

        requestRate:
            "284 req/s",

        errorRate:
            "1,2%",

        latency:
            "178 ms",

        icon:
            Server,
    },

    {
        id:
            "booking-service",

        name:
            "BOOKING-SERVICE",

        type:
            "SERVICE",

        status:
            "UP",

        requestRate:
            "216 req/s",

        errorRate:
            "0,9%",

        latency:
            "214 ms",

        icon:
            Server,
    },

    {
        id:
            "provider-service",

        name:
            "PROVIDER-SERVICE",

        type:
            "SERVICE",

        status:
            "UP",

        requestRate:
            "132 req/s",

        errorRate:
            "0,6%",

        latency:
            "156 ms",

        icon:
            Server,
    },
];

const BOOKING_DEPENDENCIES: TopologyNodeData[] = [
    {
        id:
            "payment-service",

        name:
            "PAYMENT-SERVICE",

        type:
            "SERVICE",

        status:
            "DEGRADED",

        requestRate:
            "168 req/s",

        errorRate:
            "2,8%",

        latency:
            "420 ms",

        icon:
            Server,
    },

    {
        id:
            "call-service",

        name:
            "CALL-SERVICE",

        type:
            "SERVICE",

        status:
            "UP",

        requestRate:
            "64 req/s",

        errorRate:
            "0,4%",

        latency:
            "118 ms",

        icon:
            Server,
    },
];

const DATA_NODES: TopologyNodeData[] = [
    {
        id:
            "payment-mysql",

        name:
            "MySQL payment_db",

        type:
            "DATABASE",

        status:
            "DEGRADED",

        requestRate:
            "148 op/s",

        errorRate:
            "0,8%",

        latency:
            "210 ms",

        icon:
            Database,
    },

    {
        id:
            "redis",

        name:
            "Redis",

        type:
            "CACHE",

        status:
            "UP",

        requestRate:
            "486 op/s",

        errorRate:
            "0,1%",

        latency:
            "26 ms",

        icon:
            Boxes,
    },
];

const EXTERNAL_NODE: TopologyNodeData = {
    id:
        "external-payment",

    name:
        "External Payment",

    type:
        "EXTERNAL",

    status:
        "UP",

    requestRate:
        "38 req/s",

    errorRate:
        "0,3%",

    latency:
        "480 ms",

    icon:
        Cloud,
};

export default function AdminTopologyGraph({
    onPressNode,
}: Props) {
    return (
        <View className="rounded-lg border border-border bg-white px-3 py-4">
            {/* Client */}
            <GraphLevelLabel
                label="Client"
            />

            <View className="items-center">
                <AdminTopologyNode
                    node={
                        CLIENT_NODE
                    }
                    compact
                    onPress={() => {
                        onPressNode?.(
                            CLIENT_NODE,
                        );
                    }}
                />
            </View>

            <VerticalConnection
                requestRate="520 req/s"
                status="UP"
            />

            {/* Gateway */}
            <GraphLevelLabel
                label="Gateway"
            />

            <View className="items-center">
                <AdminTopologyNode
                    node={
                        GATEWAY_NODE
                    }
                    onPress={() => {
                        onPressNode?.(
                            GATEWAY_NODE,
                        );
                    }}
                />
            </View>

            <VerticalConnection
                requestRate="612 req/s"
                status="UP"
            />

            {/* Core services */}
            <GraphLevelLabel
                label="Core services"
            />

            <View className="gap-2">
                {MAIN_SERVICES.map(
                    (node) => (
                        <ConnectionNodeRow
                            key={
                                node.id
                            }
                            node={
                                node
                            }
                            onPress={() => {
                                onPressNode?.(
                                    node,
                                );
                            }}
                        />
                    ),
                )}
            </View>

            <VerticalConnection
                requestRate="162 req/s"
                status="DEGRADED"
                label="Booking downstream"
            />

            {/* Booking dependencies */}
            <GraphLevelLabel
                label="Downstream services"
            />

            <View className="gap-2">
                {BOOKING_DEPENDENCIES.map(
                    (node) => (
                        <ConnectionNodeRow
                            key={
                                node.id
                            }
                            node={
                                node
                            }
                            onPress={() => {
                                onPressNode?.(
                                    node,
                                );
                            }}
                        />
                    ),
                )}
            </View>

            <VerticalConnection
                requestRate="148 op/s"
                status="DEGRADED"
                label="Payment dependencies"
            />

            {/* Data */}
            <GraphLevelLabel
                label="Data layer"
            />

            <View className="gap-2">
                {DATA_NODES.map(
                    (node) => (
                        <ConnectionNodeRow
                            key={
                                node.id
                            }
                            node={
                                node
                            }
                            onPress={() => {
                                onPressNode?.(
                                    node,
                                );
                            }}
                        />
                    ),
                )}
            </View>

            <VerticalConnection
                requestRate="38 req/s"
                status="UP"
            />

            {/* External */}
            <GraphLevelLabel
                label="External"
            />

            <View className="items-center">
                <AdminTopologyNode
                    node={
                        EXTERNAL_NODE
                    }
                    compact
                    onPress={() => {
                        onPressNode?.(
                            EXTERNAL_NODE,
                        );
                    }}
                />
            </View>

            <View className="mt-5 border-t border-border pt-4">
                <View className="flex-row flex-wrap gap-x-4 gap-y-2">
                    <LegendItem
                        label="UP"
                        dotClassName="bg-success"
                    />

                    <LegendItem
                        label="DEGRADED"
                        dotClassName="bg-amber-500"
                    />

                    <LegendItem
                        label="DOWN"
                        dotClassName="bg-danger"
                    />

                    <LegendItem
                        label="UNKNOWN"
                        dotClassName="bg-slate-400"
                    />
                </View>
            </View>
        </View>
    );
}

function ConnectionNodeRow({
    node,
    onPress,
}: {
    node:
    TopologyNodeData;

    onPress: () => void;
}) {
    return (
        <View className="flex-row items-center gap-2">
            <View className="w-6 items-center">
                <View className="h-px w-full bg-border" />
            </View>

            <View className="flex-1">
                <AdminTopologyNode
                    node={
                        node
                    }
                    compact
                    onPress={
                        onPress
                    }
                />
            </View>
        </View>
    );
}

function VerticalConnection({
    requestRate,
    status,
    label,
}: {
    requestRate: string;

    status:
    "UP"
    | "DEGRADED"
    | "DOWN";

    label?: string;
}) {
    const lineClass =
        status ===
            "DOWN"
            ? "bg-danger"
            : status ===
                "DEGRADED"
                ? "bg-amber-400"
                : "bg-[#587C8D]";

    return (
        <View className="items-center py-2">
            <View
                className={`h-6 w-px ${lineClass}`}
            />

            <View className="rounded bg-background px-2 py-1">
                <Text className="text-[8px] font-medium text-text-secondary">
                    {label
                        ? `${label} · `
                        : ""}
                    {
                        requestRate
                    }
                </Text>
            </View>

            <Text className="mt-1 text-[10px] text-[#587C8D]">
                ↓
            </Text>
        </View>
    );
}

function GraphLevelLabel({
    label,
}: {
    label: string;
}) {
    return (
        <View className="mb-2 flex-row items-center gap-2">
            <Globe2
                size={12}
                color="#64748B"
            />

            <Text className="text-[9px] font-semibold uppercase tracking-wide text-text-secondary">
                {label}
            </Text>
        </View>
    );
}

function LegendItem({
    label,
    dotClassName,
}: {
    label: string;

    dotClassName: string;
}) {
    return (
        <View className="flex-row items-center gap-1.5">
            <View
                className={`h-2 w-2 rounded-full ${dotClassName}`}
            />

            <Text className="text-[8px] font-medium text-text-secondary">
                {label}
            </Text>
        </View>
    );
}
