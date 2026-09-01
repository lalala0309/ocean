import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminTraceStatus =
    | "SUCCESS"
    | "SLOW"
    | "ERROR"
    | "TIMEOUT";

export type AdminTraceItemData = {
    traceId: string;

    method:
    | "GET"
    | "POST"
    | "PUT"
    | "DELETE";

    endpoint: string;

    status:
    AdminTraceStatus;

    duration: string;

    spanCount: number;

    serviceCount: number;

    bookingId?: string;

    paymentId?: string;

    path: string[];

    createdAt: string;
};

type Props = {
    trace:
    AdminTraceItemData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminTraceItem({
    trace,
    showDivider = true,
    onPress,
}: Props) {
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
                <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                        <MethodBadge
                            method={
                                trace.method
                            }
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm font-semibold text-text"
                        >
                            {
                                trace.endpoint
                            }
                        </Text>

                        <TraceStatusBadge
                            status={
                                trace.status
                            }
                        />
                    </View>

                    <Text className="mt-2 text-[10px] font-medium text-[#587C8D]">
                        Trace ·{" "}
                        {
                            trace.traceId
                        }
                    </Text>

                    <Text className="mt-1 text-[10px] text-text-secondary">
                        {
                            trace.duration
                        }{" "}
                        ·{" "}
                        {
                            trace.spanCount
                        }{" "}
                        span ·{" "}
                        {
                            trace.serviceCount
                        }{" "}
                        service
                    </Text>

                    <View className="mt-3 flex-row flex-wrap items-center gap-1">
                        {trace.path.map(
                            (
                                value,
                                index,
                            ) => (
                                <View
                                    key={`${trace.traceId}-${value}-${index}`}
                                    className="flex-row items-center"
                                >
                                    <Text className="text-[9px] font-medium text-text-secondary">
                                        {
                                            value
                                        }
                                    </Text>

                                    {index !==
                                        trace
                                            .path
                                            .length -
                                        1 && (
                                            <Text className="mx-1 text-[9px] text-[#587C8D]">
                                                →
                                            </Text>
                                        )}
                                </View>
                            ),
                        )}
                    </View>

                    {(trace.bookingId ||
                        trace.paymentId) && (
                            <Text className="mt-2 text-[9px] text-text-secondary">
                                {
                                    trace.bookingId ??
                                    trace.paymentId
                                }
                            </Text>
                        )}
                </View>

                <Text className="text-[9px] text-text-secondary">
                    {
                        trace.createdAt
                    }
                </Text>
            </View>
        </Pressable>
    );
}

function MethodBadge({
    method,
}: {
    method:
    AdminTraceItemData["method"];
}) {
    return (
        <View className="rounded bg-sky px-2 py-1">
            <Text className="text-[8px] font-bold text-primary">
                {method}
            </Text>
        </View>
    );
}

function TraceStatusBadge({
    status,
}: {
    status:
    AdminTraceStatus;
}) {
    const config =
        status ===
            "SUCCESS"
            ? {
                container:
                    "bg-emerald-50",

                text:
                    "text-success",
            }
            : status ===
                "SLOW"
                ? {
                    container:
                        "bg-amber-50",

                    text:
                        "text-amber-700",
                }
                : {
                    container:
                        "bg-red-50",

                    text:
                        "text-danger",
                };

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
