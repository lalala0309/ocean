import DateTimePicker, {
    type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import {
    CalendarDays,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

export type ExportPeriod =
    | "7D"
    | "30D"
    | "3M"
    | "6M"
    | "1Y"
    | "CUSTOM";

type Props = {
    startDate: Date;

    endDate: Date;

    period: ExportPeriod;

    onChange: (data: {
        startDate: Date;
        endDate: Date;
        period: ExportPeriod;
    }) => void;
};

const PRESETS = [
    {
        label: "7 ngày",
        value: "7D" as const,
    },
    {
        label: "30 ngày",
        value: "30D" as const,
    },
    {
        label: "3 tháng",
        value: "3M" as const,
    },
    {
        label: "6 tháng",
        value: "6M" as const,
    },
    {
        label: "1 năm",
        value: "1Y" as const,
    },
];

export default function AdminExportDateRangePicker({
    startDate,
    endDate,
    period,
    onChange,
}: Props) {
    const [
        showStart,
        setShowStart,
    ] = useState(false);

    const [
        showEnd,
        setShowEnd,
    ] = useState(false);

    const applyPreset = (
        value:
            Exclude<
                ExportPeriod,
                "CUSTOM"
            >,
    ) => {
        const end =
            new Date();

        const start =
            new Date(end);

        start.setHours(
            0,
            0,
            0,
            0,
        );

        end.setHours(
            23,
            59,
            59,
            999,
        );

        switch (value) {
            case "7D":
                start.setDate(
                    start.getDate() -
                    6,
                );
                break;

            case "30D":
                start.setDate(
                    start.getDate() -
                    29,
                );
                break;

            case "3M":
                start.setMonth(
                    start.getMonth() -
                    3,
                );
                break;

            case "6M":
                start.setMonth(
                    start.getMonth() -
                    6,
                );
                break;

            case "1Y":
                start.setFullYear(
                    start.getFullYear() -
                    1,
                );
                break;
        }

        onChange({
            startDate:
                start,
            endDate:
                end,
            period:
                value,
        });
    };

    const changeStart = (
        event:
            DateTimePickerEvent,
        date?: Date,
    ) => {
        setShowStart(
            false,
        );

        if (
            event.type ===
            "dismissed" ||
            !date
        ) {
            return;
        }

        const next =
            new Date(date);

        next.setHours(
            0,
            0,
            0,
            0,
        );

        onChange({
            startDate:
                next,
            endDate,
            period:
                "CUSTOM",
        });
    };

    const changeEnd = (
        event:
            DateTimePickerEvent,
        date?: Date,
    ) => {
        setShowEnd(
            false,
        );

        if (
            event.type ===
            "dismissed" ||
            !date
        ) {
            return;
        }

        const next =
            new Date(date);

        next.setHours(
            23,
            59,
            59,
            999,
        );

        onChange({
            startDate,
            endDate:
                next,
            period:
                "CUSTOM",
        });
    };

    return (
        <View>
            <View className="flex-row gap-2">
                <DateButton
                    label="Từ ngày"
                    value={formatDate(
                        startDate,
                    )}
                    onPress={() => {
                        setShowStart(
                            true,
                        );
                    }}
                />

                <DateButton
                    label="Đến ngày"
                    value={formatDate(
                        endDate,
                    )}
                    onPress={() => {
                        setShowEnd(
                            true,
                        );
                    }}
                />
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={
                    false
                }
                className="mt-3"
                contentContainerStyle={{
                    gap: 8,
                }}
            >
                {PRESETS.map(
                    (item) => {
                        const active =
                            period ===
                            item.value;

                        return (
                            <Pressable
                                key={
                                    item.value
                                }
                                onPress={() => {
                                    applyPreset(
                                        item.value,
                                    );
                                }}
                                className={`rounded-xl border px-4 py-2 ${active
                                    ? "border-[#587C8D] bg-[#587C8D]"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-xs font-bold ${active
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {
                                        item.label
                                    }
                                </Text>
                            </Pressable>
                        );
                    },
                )}

                {period ===
                    "CUSTOM" && (
                        <View className="rounded-xl border border-[#587C8D] bg-[#587C8D] px-4 py-2">
                            <Text className="text-xs font-bold text-white">
                                Tùy chọn
                            </Text>
                        </View>
                    )}
            </ScrollView>

            {showStart && (
                <DateTimePicker
                    value={
                        startDate
                    }
                    mode="date"
                    maximumDate={
                        endDate
                    }
                    onChange={
                        changeStart
                    }
                />
            )}

            {showEnd && (
                <DateTimePicker
                    value={
                        endDate
                    }
                    mode="date"
                    minimumDate={
                        startDate
                    }
                    maximumDate={
                        new Date()
                    }
                    onChange={
                        changeEnd
                    }
                />
            )}
        </View>
    );
}

function DateButton({
    label,
    value,
    onPress,
}: {
    label: string;
    value: string;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-1 rounded-xl border border-border bg-white px-3 py-3 active:bg-cream"
        >
            <Text className="text-[10px] font-bold uppercase text-text-secondary">
                {label}
            </Text>

            <View className="mt-1.5 flex-row items-center gap-2">
                <CalendarDays
                    size={16}
                    color="#587C8D"
                />

                <Text className="flex-1 text-sm font-black text-text">
                    {value}
                </Text>
            </View>
        </Pressable>
    );
}

function formatDate(
    date: Date,
) {
    return date.toLocaleDateString(
        "vi-VN",
    );
}
