import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

import type {
    TrafficTimeRange,
} from "./AdminTrafficFilterBar";

type TrendMode =
    | "REQUEST"
    | "LATENCY"
    | "ERROR";

type TrendPoint = {
    label: string;
    value: number;
    spike?: boolean;
};

type Props = {
    range: TrafficTimeRange;
};

const REQUEST_DATA: Record<
    TrafficTimeRange,
    TrendPoint[]
> = {
    "1H": [
        {
            label: "00",
            value: 620,
        },
        {
            label: "10",
            value: 710,
        },
        {
            label: "20",
            value: 685,
        },
        {
            label: "30",
            value: 820,
        },
        {
            label: "40",
            value: 1280,
            spike: true,
        },
        {
            label: "50",
            value: 842,
        },
    ],

    "24H": [
        {
            label: "00h",
            value: 4200,
        },
        {
            label: "04h",
            value: 2800,
        },
        {
            label: "08h",
            value: 7100,
        },
        {
            label: "12h",
            value: 9400,
        },
        {
            label: "16h",
            value: 13800,
            spike: true,
        },
        {
            label: "20h",
            value: 10200,
        },
    ],

    "7D": [
        {
            label: "T2",
            value: 58400,
        },
        {
            label: "T3",
            value: 62100,
        },
        {
            label: "T4",
            value: 60300,
        },
        {
            label: "T5",
            value: 67100,
        },
        {
            label: "T6",
            value: 71500,
        },
        {
            label: "T7",
            value: 97200,
            spike: true,
        },
        {
            label: "CN",
            value: 68400,
        },
    ],

    "30D": [
        {
            label: "T1",
            value: 268000,
        },
        {
            label: "T2",
            value: 291000,
        },
        {
            label: "T3",
            value: 382000,
            spike: true,
        },
        {
            label: "T4",
            value: 338000,
        },
    ],
};

const LATENCY_DATA: Record<
    TrafficTimeRange,
    TrendPoint[]
> = {
    "1H": [
        {
            label: "00",
            value: 92,
        },
        {
            label: "10",
            value: 104,
        },
        {
            label: "20",
            value: 98,
        },
        {
            label: "30",
            value: 126,
        },
        {
            label: "40",
            value: 420,
            spike: true,
        },
        {
            label: "50",
            value: 144,
        },
    ],

    "24H": [
        {
            label: "00h",
            value: 94,
        },
        {
            label: "04h",
            value: 88,
        },
        {
            label: "08h",
            value: 126,
        },
        {
            label: "12h",
            value: 148,
        },
        {
            label: "16h",
            value: 420,
            spike: true,
        },
        {
            label: "20h",
            value: 172,
        },
    ],

    "7D": [
        {
            label: "T2",
            value: 112,
        },
        {
            label: "T3",
            value: 121,
        },
        {
            label: "T4",
            value: 118,
        },
        {
            label: "T5",
            value: 136,
        },
        {
            label: "T6",
            value: 142,
        },
        {
            label: "T7",
            value: 390,
            spike: true,
        },
        {
            label: "CN",
            value: 152,
        },
    ],

    "30D": [
        {
            label: "T1",
            value: 124,
        },
        {
            label: "T2",
            value: 132,
        },
        {
            label: "T3",
            value: 348,
            spike: true,
        },
        {
            label: "T4",
            value: 146,
        },
    ],
};

const ERROR_DATA: Record<
    TrafficTimeRange,
    TrendPoint[]
> = {
    "1H": [
        {
            label: "00",
            value: 0.8,
        },
        {
            label: "10",
            value: 1.1,
        },
        {
            label: "20",
            value: 0.9,
        },
        {
            label: "30",
            value: 1.2,
        },
        {
            label: "40",
            value: 3.8,
            spike: true,
        },
        {
            label: "50",
            value: 1.4,
        },
    ],

    "24H": [
        {
            label: "00h",
            value: 0.8,
        },
        {
            label: "04h",
            value: 0.6,
        },
        {
            label: "08h",
            value: 1.1,
        },
        {
            label: "12h",
            value: 1.4,
        },
        {
            label: "16h",
            value: 4.1,
            spike: true,
        },
        {
            label: "20h",
            value: 1.6,
        },
    ],

    "7D": [
        {
            label: "T2",
            value: 1.0,
        },
        {
            label: "T3",
            value: 1.2,
        },
        {
            label: "T4",
            value: 1.1,
        },
        {
            label: "T5",
            value: 1.4,
        },
        {
            label: "T6",
            value: 1.5,
        },
        {
            label: "T7",
            value: 3.6,
            spike: true,
        },
        {
            label: "CN",
            value: 1.3,
        },
    ],

    "30D": [
        {
            label: "T1",
            value: 1.1,
        },
        {
            label: "T2",
            value: 1.3,
        },
        {
            label: "T3",
            value: 3.2,
            spike: true,
        },
        {
            label: "T4",
            value: 1.4,
        },
    ],
};

export default function AdminTrafficTrendChart({
    range,
}: Props) {
    const [
        mode,
        setMode,
    ] =
        useState<TrendMode>(
            "REQUEST",
        );

    const data =
        useMemo(() => {
            if (
                mode ===
                "LATENCY"
            ) {
                return LATENCY_DATA[
                    range
                ];
            }

            if (
                mode ===
                "ERROR"
            ) {
                return ERROR_DATA[
                    range
                ];
            }

            return REQUEST_DATA[
                range
            ];
        }, [
            mode,
            range,
        ]);

    const maxValue =
        Math.max(
            ...data.map(
                (item) =>
                    item.value,
            ),
            1,
        );

    const peak =
        data.reduce(
            (
                current,
                item,
            ) =>
                item.value >
                    current.value
                    ? item
                    : current,
            data[0],
        );

    return (
        <View className="overflow-hidden rounded-lg border border-border bg-white">
            {/* Mode */}
            <View className="flex-row border-b border-border px-3 py-3">
                <TrendModeButton
                    label="Request"
                    active={
                        mode ===
                        "REQUEST"
                    }
                    onPress={() => {
                        setMode(
                            "REQUEST",
                        );
                    }}
                />

                <TrendModeButton
                    label="Latency"
                    active={
                        mode ===
                        "LATENCY"
                    }
                    onPress={() => {
                        setMode(
                            "LATENCY",
                        );
                    }}
                />

                <TrendModeButton
                    label="Lỗi"
                    active={
                        mode ===
                        "ERROR"
                    }
                    onPress={() => {
                        setMode(
                            "ERROR",
                        );
                    }}
                />
            </View>

            {/* Chart */}
            <View className="px-4 pb-4 pt-5">
                <View className="h-44 flex-row items-end gap-2">
                    {data.map(
                        (
                            item,
                            index,
                        ) => {
                            const height =
                                Math.max(
                                    12,
                                    (item.value /
                                        maxValue) *
                                    125,
                                );

                            return (
                                <View
                                    key={`${item.label}-${index}`}
                                    className="flex-1 items-center justify-end"
                                >
                                    {item.spike && (
                                        <View className="mb-1 rounded bg-amber-50 px-1.5 py-1">
                                            <Text className="text-[7px] font-bold text-amber-700">
                                                SPIKE
                                            </Text>
                                        </View>
                                    )}

                                    <View
                                        className={`w-full rounded-t-sm ${item.spike
                                            ? "bg-amber-500"
                                            : "bg-[#587C8D]"
                                            }`}
                                        style={{
                                            height,
                                        }}
                                    />

                                    <Text
                                        numberOfLines={
                                            1
                                        }
                                        className="mt-2 text-[8px] text-text-secondary"
                                    >
                                        {
                                            item.label
                                        }
                                    </Text>
                                </View>
                            );
                        },
                    )}
                </View>
            </View>

            {/* Summary */}
            <View className="flex-row border-t border-border">
                <TrendSummary
                    label="Peak"
                    value={
                        formatValue(
                            peak.value,
                            mode,
                        )
                    }
                    showDivider
                />

                <TrendSummary
                    label="Thời điểm"
                    value={
                        peak.label
                    }
                    showDivider
                />

                <TrendSummary
                    label="So kỳ trước"
                    value="+12,4%"
                    valueClassName="text-[#587C8D]"
                />
            </View>
        </View>
    );
}

function TrendModeButton({
    label,
    active,
    onPress,
}: {
    label: string;

    active: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`mr-2 rounded-md px-3 py-2 ${active
                ? "bg-[#587C8D]"
                : "bg-background"
                }`}
        >
            <Text
                className={`text-[10px] font-semibold ${active
                    ? "text-white"
                    : "text-text-secondary"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function TrendSummary({
    label,
    value,
    valueClassName = "text-text",
    showDivider = false,
}: {
    label: string;

    value: string;

    valueClassName?: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-3 py-3 ${showDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-[9px] text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`mt-1 text-xs font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

function formatValue(
    value: number,
    mode: TrendMode,
) {
    if (
        mode ===
        "LATENCY"
    ) {
        return `${value} ms`;
    }

    if (
        mode ===
        "ERROR"
    ) {
        return `${value}%`;
    }

    if (
        value >=
        1000000
    ) {
        return `${(
            value /
            1000000
        ).toFixed(
            1,
        )}M`;
    }

    if (
        value >=
        1000
    ) {
        return `${(
            value /
            1000
        ).toFixed(
            1,
        )}K`;
    }

    return String(
        value,
    );
}
