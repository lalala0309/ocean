import {
    ChevronRight,
    Database,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type DatabaseInstanceStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

export type AdminDatabaseInstanceData = {
    id: string;

    name: string;

    serviceName: string;

    host: string;

    port: number;

    status:
    DatabaseInstanceStatus;

    connections: number;

    maxConnections: number;

    qps: string;

    avgLatency: string;

    storage: string;
};

type Props = {
    item:
    AdminDatabaseInstanceData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminDatabaseInstanceItem({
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
                    <Database
                        size={16}
                        color="#587C8D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.name}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.serviceName}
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

                    <Text className="mt-2 text-[9px] text-[#587C8D]">
                        {item.host}:{item.port}
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="CONNECTION"
                            value={`${item.connections}/${item.maxConnections}`}
                        />

                        <Metric
                            label="QPS"
                            value={item.qps}
                        />

                        <Metric
                            label="AVG"
                            value={item.avgLatency}
                        />

                        <Metric
                            label="STORAGE"
                            value={item.storage}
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
        DatabaseInstanceStatus,
) {
    if (status === "UP") {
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
