import {
    Clock3,
    Database,
    Network,
    RotateCcw,
    Server,
} from "lucide-react-native";

import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

export type TraceSpanStatus =
    | "SUCCESS"
    | "SLOW"
    | "ERROR"
    | "TIMEOUT"
    | "RETRY";

export type TraceSpanType =
    | "GATEWAY"
    | "SERVICE"
    | "DATABASE"
    | "CACHE"
    | "EXTERNAL";

export type AdminTraceSpanData = {
    spanId: string;

    parentSpanId?: string;

    name: string;

    source: string;

    destination: string;

    type: TraceSpanType;

    status: TraceSpanStatus;

    operation: string;

    startOffset: string;

    duration: string;

    durationMs: number;

    percentage: string;

    retryCount: number;

    timeout: boolean;

    errorMessage?: string;

    children?: AdminTraceSpanData[];
};

type Props = {
    span: AdminTraceSpanData;

    showLine?: boolean;

    level?: number;

    children?: React.ReactNode;
};

export default function AdminTraceSpanItem({
    span,
    showLine = false,
    level = 0,
    children,
}: Props) {
    const Icon =
        getSpanIcon(
            span.type,
        );

    return (
        <View className="flex-row items-stretch">
            <View className="w-8 items-center">
                <View
                    className={`h-8 w-8 items-center justify-center rounded-md ${getContainerClass(
                        span.status,
                    )}`}
                >
                    <Icon
                        size={14}
                        color={
                            getIconColor(
                                span.status,
                            )
                        }
                    />
                </View>

                {showLine && (
                    <View className="w-px flex-1 bg-border" />
                )}
            </View>

            <View
                className="flex-1 pb-4"
                style={{
                    paddingLeft:
                        12 +
                        level *
                        10,
                }}
            >
                <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1">
                        <Text className="text-xs font-semibold text-text">
                            {
                                span.name
                            }
                        </Text>

                        <Text className="mt-1 text-[9px] text-text-secondary">
                            {
                                span.source
                            }{" "}
                            →{" "}
                            {
                                span.destination
                            }
                        </Text>
                    </View>

                    <SpanStatusBadge
                        status={
                            span.status
                        }
                    />
                </View>

                <View className="mt-2 flex-row flex-wrap gap-x-3 gap-y-1">
                    <Text className="text-[9px] text-text-secondary">
                        {
                            span.startOffset
                        }
                    </Text>

                    <Text className="text-[9px] font-semibold text-[#587C8D]">
                        {
                            span.duration
                        }
                    </Text>

                    <Text className="text-[9px] text-text-secondary">
                        {
                            span.percentage
                        }
                    </Text>
                </View>

                <View className="mt-3 rounded-md bg-background px-3 py-2">
                    <Text className="text-[9px] text-text-secondary">
                        Span ID
                    </Text>

                    <Text
                        selectable
                        className="mt-1 text-[10px] font-semibold text-text"
                    >
                        {
                            span.spanId
                        }
                    </Text>

                    {span.parentSpanId && (
                        <>
                            <Text className="mt-2 text-[9px] text-text-secondary">
                                Parent Span
                            </Text>

                            <Text
                                selectable
                                className="mt-1 text-[10px] font-semibold text-text"
                            >
                                {
                                    span.parentSpanId
                                }
                            </Text>
                        </>
                    )}

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        Operation
                    </Text>

                    <Text className="mt-1 text-[10px] font-semibold text-text">
                        {
                            span.operation
                        }
                    </Text>
                </View>

                {(span.retryCount >
                    0 ||
                    span.timeout) && (
                        <View className="mt-2 flex-row flex-wrap gap-2">
                            {span.retryCount >
                                0 && (
                                    <View className="flex-row items-center gap-1 rounded bg-amber-50 px-2 py-1">
                                        <RotateCcw
                                            size={10}
                                            color="#B45309"
                                        />

                                        <Text className="text-[8px] font-semibold text-amber-700">
                                            Retry{" "}
                                            {
                                                span.retryCount
                                            }
                                        </Text>
                                    </View>
                                )}

                            {span.timeout && (
                                <View className="flex-row items-center gap-1 rounded bg-red-50 px-2 py-1">
                                    <Clock3
                                        size={10}
                                        color="#DC2626"
                                    />

                                    <Text className="text-[8px] font-semibold text-danger">
                                        Timeout
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}

                {span.errorMessage && (
                    <View className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2">
                        <Text className="text-[9px] leading-4 text-red-700">
                            {
                                span.errorMessage
                            }
                        </Text>
                    </View>
                )}

                {children}
            </View>
        </View>
    );
}

function SpanStatusBadge({
    status,
}: {
    status:
    TraceSpanStatus;
}) {
    const config =
        getStatusConfig(
            status,
        );

    return (
        <View
            className={`rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[8px] font-bold ${config.text}`}
            >
                {status}
            </Text>
        </View>
    );
}

function getSpanIcon(
    type:
        TraceSpanType,
): LucideIcon {
    switch (type) {
        case "DATABASE":
        case "CACHE":
            return Database;

        case "GATEWAY":
        case "EXTERNAL":
            return Network;

        default:
            return Server;
    }
}

function getContainerClass(
    status:
        TraceSpanStatus,
) {
    if (
        status ===
        "ERROR" ||
        status ===
        "TIMEOUT"
    ) {
        return "bg-red-50";
    }

    if (
        status ===
        "SLOW" ||
        status ===
        "RETRY"
    ) {
        return "bg-amber-50";
    }

    return "bg-sky";
}

function getIconColor(
    status:
        TraceSpanStatus,
) {
    if (
        status ===
        "ERROR" ||
        status ===
        "TIMEOUT"
    ) {
        return "#DC2626";
    }

    if (
        status ===
        "SLOW" ||
        status ===
        "RETRY"
    ) {
        return "#D97706";
    }

    return "#587C8D";
}

function getStatusConfig(
    status:
        TraceSpanStatus,
) {
    if (
        status ===
        "SUCCESS"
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
        "SLOW" ||
        status ===
        "RETRY"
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
