import {
    ChevronRight,
    GitBranch,
    RotateCcw,
    ShieldCheck,
    TriangleAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type DependencyStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

export type DependencyDirection =
    | "UPSTREAM"
    | "DOWNSTREAM";

export type DependencySource =
    | "DECLARED"
    | "TRACE";

export type AdminDependencyItemData = {
    id: string;

    ownerService: string;

    dependencyName: string;

    direction:
    DependencyDirection;

    status:
    DependencyStatus;

    source:
    DependencySource;

    required: boolean;

    hasFallback: boolean;

    circuitBreaker:
    | "CLOSED"
    | "OPEN"
    | "HALF_OPEN"
    | "NONE";

    retryEnabled: boolean;

    requestRate: string;

    errorRate: string;

    latency: string;

    affectedFunctionCount: number;
};

type Props = {
    item:
    AdminDependencyItemData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminDependencyItem({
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
            onPress={
                onPress
            }
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                    <GitBranch
                        size={16}
                        color="#587C8D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {
                                    item.dependencyName
                                }
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    item.direction
                                }
                                {" · "}
                                {
                                    item.source ===
                                        "DECLARED"
                                        ? "Khai báo"
                                        : "Suy ra từ trace"
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {
                                    item.status
                                }
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[10px] text-text-secondary">
                        {
                            item.ownerService
                        }
                        {" → "}
                        {
                            item.dependencyName
                        }
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-2">
                        {item.required && (
                            <Badge
                                icon={
                                    TriangleAlert
                                }
                                label="Bắt buộc"
                                className="bg-red-50"
                                textClassName="text-danger"
                            />
                        )}

                        {item.hasFallback && (
                            <Badge
                                icon={
                                    ShieldCheck
                                }
                                label="Có fallback"
                                className="bg-emerald-50"
                                textClassName="text-success"
                            />
                        )}

                        {item.retryEnabled && (
                            <Badge
                                icon={
                                    RotateCcw
                                }
                                label="Retry"
                                className="bg-amber-50"
                                textClassName="text-amber-700"
                            />
                        )}
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="RATE"
                            value={
                                item.requestRate
                            }
                        />

                        <Metric
                            label="ERR"
                            value={
                                item.errorRate
                            }
                        />

                        <Metric
                            label="P95"
                            value={
                                item.latency
                            }
                        />

                        <Metric
                            label="IMPACT"
                            value={`${item.affectedFunctionCount} chức năng`}
                        />
                    </View>

                    {item.circuitBreaker !==
                        "NONE" && (
                            <Text className="mt-2 text-[9px] text-text-secondary">
                                Circuit breaker:{" "}
                                <Text className="font-medium text-[#587C8D]">
                                    {
                                        item.circuitBreaker
                                    }
                                </Text>
                            </Text>
                        )}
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

function Badge({
    icon: Icon,
    label,
    className,
    textClassName,
}: {
    icon: any;
    label: string;
    className: string;
    textClassName: string;
}) {
    return (
        <View
            className={`flex-row items-center gap-1 rounded px-2 py-1 ${className}`}
        >
            <Icon
                size={10}
                color="#64748B"
            />

            <Text
                className={`text-[8px] font-medium ${textClassName}`}
            >
                {label}
            </Text>
        </View>
    );
}

function getStatusConfig(
    status:
        DependencyStatus,
) {
    if (
        status ===
        "UP"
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
