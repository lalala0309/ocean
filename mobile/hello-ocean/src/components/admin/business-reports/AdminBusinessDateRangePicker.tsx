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

export type BusinessReportPeriod =
    | "7D"
    | "30D"
    | "3M"
    | "6M"
    | "1Y"
    | "CUSTOM";

type Props = {
    startDate: Date;

    endDate: Date;

    selectedPeriod:
    BusinessReportPeriod;

    onChange: (data: {
        startDate: Date;
        endDate: Date;
        period:
        BusinessReportPeriod;
    }) => void;
};

const PERIODS: {
    label: string;
    value:
    Exclude<
        BusinessReportPeriod,
        "CUSTOM"
    >;
}[] = [
        {
            label: "7 ngày",
            value: "7D",
        },
        {
            label: "30 ngày",
            value: "30D",
        },
        {
            label: "3 tháng",
            value: "3M",
        },
        {
            label: "6 tháng",
            value: "6M",
        },
        {
            label: "1 năm",
            value: "1Y",
        },
    ];

export default function AdminBusinessDateRangePicker({
    startDate,
    endDate,
    selectedPeriod,
    onChange,
}: Props) {
    const [
        showStartPicker,
        setShowStartPicker,
    ] = useState(false);

    const [
        showEndPicker,
        setShowEndPicker,
    ] = useState(false);

    const applyPreset = (
        period:
            Exclude<
                BusinessReportPeriod,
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

        switch (period) {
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
            period,
        });
    };

    const handleStartChange = (
        event:
            DateTimePickerEvent,
        selectedDate?:
            Date,
    ) => {
        setShowStartPicker(
            false,
        );

        if (
            event.type ===
            "dismissed" ||
            !selectedDate
        ) {
            return;
        }

        const nextStart =
            new Date(
                selectedDate,
            );

        nextStart.setHours(
            0,
            0,
            0,
            0,
        );

        onChange({
            startDate:
                nextStart,
            endDate,
            period:
                "CUSTOM",
        });
    };

    const handleEndChange = (
        event:
            DateTimePickerEvent,
        selectedDate?:
            Date,
    ) => {
        setShowEndPicker(
            false,
        );

        if (
            event.type ===
            "dismissed" ||
            !selectedDate
        ) {
            return;
        }

        const nextEnd =
            new Date(
                selectedDate,
            );

        nextEnd.setHours(
            23,
            59,
            59,
            999,
        );

        onChange({
            startDate,
            endDate:
                nextEnd,
            period:
                "CUSTOM",
        });
    };

    return (
        <View>
            <View className="flex-row gap-2">
                {/* Start date */}
                <Pressable
                    onPress={() => {
                        setShowStartPicker(
                            true,
                        );
                    }}
                    className="flex-1 rounded-xl border border-border bg-white px-3 py-3 active:bg-cream"
                >
                    <Text className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                        Từ ngày
                    </Text>

                    <View className="mt-1.5 flex-row items-center gap-2">
                        <CalendarDays
                            size={16}
                            color="#587C8D"
                        />

                        <Text
                            numberOfLines={
                                1
                            }
                            className="flex-1 text-sm font-black text-text"
                        >
                            {formatDate(
                                startDate,
                            )}
                        </Text>
                    </View>
                </Pressable>

                {/* End date */}
                <Pressable
                    onPress={() => {
                        setShowEndPicker(
                            true,
                        );
                    }}
                    className="flex-1 rounded-xl border border-border bg-white px-3 py-3 active:bg-cream"
                >
                    <Text className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                        Đến ngày
                    </Text>

                    <View className="mt-1.5 flex-row items-center gap-2">
                        <CalendarDays
                            size={16}
                            color="#587C8D"
                        />

                        <Text
                            numberOfLines={
                                1
                            }
                            className="flex-1 text-sm font-black text-text"
                        >
                            {formatDate(
                                endDate,
                            )}
                        </Text>
                    </View>
                </Pressable>
            </View>

            {/* Quick periods */}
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
                {PERIODS.map(
                    (period) => {
                        const active =
                            selectedPeriod ===
                            period.value;

                        return (
                            <Pressable
                                key={
                                    period.value
                                }
                                onPress={() => {
                                    applyPreset(
                                        period.value,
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
                                        period.label
                                    }
                                </Text>
                            </Pressable>
                        );
                    },
                )}

                {selectedPeriod ===
                    "CUSTOM" && (
                        <View className="rounded-xl border border-[#587C8D] bg-[#587C8D] px-4 py-2">
                            <Text className="text-xs font-bold text-white">
                                Tùy chọn
                            </Text>
                        </View>
                    )}
            </ScrollView>

            <Text className="mt-3 text-[11px] leading-5 text-text-secondary">
                Dữ liệu từ{" "}
                <Text className="font-bold text-[#587C8D]">
                    {formatDate(
                        startDate,
                    )}
                </Text>
                {" "}đến{" "}
                <Text className="font-bold text-[#587C8D]">
                    {formatDate(
                        endDate,
                    )}
                </Text>
            </Text>

            {showStartPicker && (
                <DateTimePicker
                    value={
                        startDate
                    }
                    mode="date"
                    display="default"
                    maximumDate={
                        endDate
                    }
                    onChange={
                        handleStartChange
                    }
                />
            )}

            {showEndPicker && (
                <DateTimePicker
                    value={
                        endDate
                    }
                    mode="date"
                    display="default"
                    minimumDate={
                        startDate
                    }
                    maximumDate={
                        new Date()
                    }
                    onChange={
                        handleEndChange
                    }
                />
            )}
        </View>
    );
}

function formatDate(
    date: Date,
) {
    return date.toLocaleDateString(
        "vi-VN",
    );
}
