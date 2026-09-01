import DateTimePicker, {
    type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
    CalendarDays,
    Check,
    ChevronRight,
    RotateCcw,
    X,
} from "lucide-react-native";
import {
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type BookingDateFilter =
    | "ALL"
    | "TODAY"
    | "LAST_7_DAYS"
    | "LAST_30_DAYS"
    | "THIS_MONTH"
    | "LAST_MONTH"
    | "THIS_QUARTER"
    | "THIS_YEAR"
    | "CUSTOM";

export type BookingDateFilterValue = {
    type: BookingDateFilter;
    startDate: string | null;
    endDate: string | null;
};

type Props = {
    visible: boolean;

    value: BookingDateFilterValue;

    onApply: (
        value: BookingDateFilterValue,
    ) => void;

    onClose: () => void;
};

type DateField =
    | "START"
    | "END"
    | null;

const presetOptions: {
    key: Exclude<
        BookingDateFilter,
        "CUSTOM"
    >;
    label: string;
    description: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả thời gian",
            description:
                "Không giới hạn thời gian tạo Booking",
        },
        {
            key: "TODAY",
            label: "Hôm nay",
            description:
                "Các Booking được tạo trong hôm nay",
        },
        {
            key: "LAST_7_DAYS",
            label: "7 ngày gần đây",
            description:
                "Từ 6 ngày trước đến hết hôm nay",
        },
        {
            key: "LAST_30_DAYS",
            label: "30 ngày gần đây",
            description:
                "Từ 29 ngày trước đến hết hôm nay",
        },
        {
            key: "THIS_MONTH",
            label: "Tháng này",
            description:
                "Từ ngày đầu tháng đến hôm nay",
        },
        {
            key: "LAST_MONTH",
            label: "Tháng trước",
            description:
                "Toàn bộ tháng liền trước",
        },
        {
            key: "THIS_QUARTER",
            label: "Quý này",
            description:
                "Từ đầu quý hiện tại đến hôm nay",
        },
        {
            key: "THIS_YEAR",
            label: "Năm nay",
            description:
                "Từ đầu năm đến hôm nay",
        },
    ];

export default function AdminBookingDateFilter({
    visible,
    value,
    onApply,
    onClose,
}: Props) {
    const [
        draftType,
        setDraftType,
    ] =
        useState<BookingDateFilter>(
            value.type,
        );

    const [
        draftStartDate,
        setDraftStartDate,
    ] = useState<string | null>(
        value.startDate,
    );

    const [
        draftEndDate,
        setDraftEndDate,
    ] = useState<string | null>(
        value.endDate,
    );

    const [
        activeDateField,
        setActiveDateField,
    ] =
        useState<DateField>(null);

    const [
        validationMessage,
        setValidationMessage,
    ] = useState<string | null>(
        null,
    );

    useEffect(() => {
        if (!visible) {
            return;
        }

        setDraftType(value.type);
        setDraftStartDate(
            value.startDate,
        );
        setDraftEndDate(
            value.endDate,
        );
        setActiveDateField(null);
        setValidationMessage(null);
    }, [
        visible,
        value.type,
        value.startDate,
        value.endDate,
    ]);

    const selectedLabel =
        useMemo(() => {
            if (
                draftType === "CUSTOM"
            ) {
                if (
                    draftStartDate &&
                    draftEndDate
                ) {
                    return `${formatDate(
                        draftStartDate,
                    )} - ${formatDate(
                        draftEndDate,
                    )}`;
                }

                return "Khoảng ngày tùy chỉnh";
            }

            return (
                presetOptions.find(
                    (option) =>
                        option.key ===
                        draftType,
                )?.label ??
                "Tất cả thời gian"
            );
        }, [
            draftType,
            draftStartDate,
            draftEndDate,
        ]);

    const handleSelectPreset = (
        type: Exclude<
            BookingDateFilter,
            "CUSTOM"
        >,
    ) => {
        const range =
            calculatePresetRange(
                type,
            );

        setDraftType(type);
        setDraftStartDate(
            range.startDate,
        );
        setDraftEndDate(
            range.endDate,
        );
        setActiveDateField(null);
        setValidationMessage(null);
    };

    const handleOpenStartDate =
        () => {
            setDraftType("CUSTOM");
            setActiveDateField(
                "START",
            );
            setValidationMessage(
                null,
            );
        };

    const handleOpenEndDate =
        () => {
            setDraftType("CUSTOM");
            setActiveDateField("END");
            setValidationMessage(
                null,
            );
        };

    const handleDateChange = (
        event: DateTimePickerEvent,
        selectedDate?: Date,
    ) => {
        if (
            Platform.OS ===
            "android"
        ) {
            setActiveDateField(null);
        }

        if (
            event.type ===
            "dismissed" ||
            !selectedDate
        ) {
            return;
        }

        const value =
            formatDateForStorage(
                selectedDate,
            );

        if (
            activeDateField ===
            "START"
        ) {
            setDraftStartDate(value);

            if (
                draftEndDate &&
                compareDateStrings(
                    value,
                    draftEndDate,
                ) > 0
            ) {
                setDraftEndDate(value);
            }
        }

        if (
            activeDateField === "END"
        ) {
            if (
                draftStartDate &&
                compareDateStrings(
                    selectedDate
                        ? value
                        : "",
                    draftStartDate,
                ) < 0
            ) {
                setValidationMessage(
                    "Ngày kết thúc không được trước ngày bắt đầu.",
                );

                return;
            }

            setDraftEndDate(value);
        }

        setValidationMessage(null);
    };

    const handleReset = () => {
        const range =
            calculatePresetRange(
                "ALL",
            );

        setDraftType("ALL");
        setDraftStartDate(
            range.startDate,
        );
        setDraftEndDate(
            range.endDate,
        );
        setActiveDateField(null);
        setValidationMessage(null);
    };

    const handleApply = () => {
        if (
            draftType === "CUSTOM"
        ) {
            if (
                !draftStartDate ||
                !draftEndDate
            ) {
                setValidationMessage(
                    "Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.",
                );

                return;
            }

            if (
                compareDateStrings(
                    draftStartDate,
                    draftEndDate,
                ) > 0
            ) {
                setValidationMessage(
                    "Ngày bắt đầu không được sau ngày kết thúc.",
                );

                return;
            }
        }

        onApply({
            type: draftType,
            startDate:
                draftStartDate,
            endDate: draftEndDate,
        });

        setActiveDateField(null);
        setValidationMessage(null);
        onClose();
    };

    const handleClose = () => {
        setActiveDateField(null);
        setValidationMessage(null);
        onClose();
    };

    const pickerValue =
        getPickerValue(
            activeDateField,
            draftStartDate,
            draftEndDate,
        );

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={
                handleClose
            }
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="h-[88%] rounded-t-3xl bg-white px-4 pb-5 pt-4">
                    {/* Header */}
                    <View className="flex-row items-center gap-2">
                        <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                            <CalendarDays
                                size={19}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-lg font-semibold text-text">
                                Lọc theo thời gian
                            </Text>

                            <Text className="mt-0.5 text-xs text-text-secondary">
                                Chọn nhanh hoặc thiết lập khoảng ngày
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                handleClose
                            }
                            hitSlop={8}
                            className="h-10 w-10 items-center justify-center rounded-xl bg-background active:bg-cream"
                        >
                            <X
                                size={19}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    {/* Giá trị đang chọn */}
                    <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5">
                        <CalendarDays
                            size={16}
                            color="#2F416D"
                        />

                        <View className="flex-1">
                            <Text className="text-[10px] text-text-secondary">
                                Đang chọn
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-0.5 text-sm font-medium text-primary"
                            >
                                {
                                    selectedLabel
                                }
                            </Text>
                        </View>

                        {draftType !==
                            "ALL" && (
                                <Pressable
                                    onPress={
                                        handleReset
                                    }
                                    hitSlop={8}
                                    className="flex-row items-center gap-1 rounded-lg px-2 py-1.5 active:bg-primary/10"
                                >
                                    <RotateCcw
                                        size={14}
                                        color="#2F416D"
                                    />

                                    <Text className="text-xs font-medium text-primary">
                                        Đặt lại
                                    </Text>
                                </Pressable>
                            )}
                    </View>

                    <ScrollView
                        className="mt-2 flex-1"
                        contentContainerClassName="pb-5"
                        showsVerticalScrollIndicator={
                            false
                        }
                        keyboardShouldPersistTaps="handled"
                    >
                        <SectionHeader
                            title="Chọn nhanh"
                            description="Các khoảng thời gian thường dùng"
                        />

                        <View className="overflow-hidden rounded-xl border border-border">
                            {presetOptions.map(
                                (
                                    option,
                                    index,
                                ) => (
                                    <PresetOption
                                        key={
                                            option.key
                                        }
                                        label={
                                            option.label
                                        }
                                        description={
                                            option.description
                                        }
                                        active={
                                            draftType ===
                                            option.key
                                        }
                                        showDivider={
                                            index <
                                            presetOptions.length -
                                            1
                                        }
                                        onPress={() => {
                                            handleSelectPreset(
                                                option.key,
                                            );
                                        }}
                                    />
                                ),
                            )}
                        </View>

                        <SectionHeader
                            title="Khoảng ngày tùy chỉnh"
                            description="Lọc Booking từ ngày bắt đầu đến ngày kết thúc"
                        />

                        <View className="rounded-xl border border-border bg-white p-3">
                            <DateInput
                                label="Từ ngày"
                                value={
                                    draftStartDate
                                }
                                active={
                                    draftType ===
                                    "CUSTOM" &&
                                    activeDateField ===
                                    "START"
                                }
                                onPress={
                                    handleOpenStartDate
                                }
                            />

                            <View className="my-2 h-px bg-border" />

                            <DateInput
                                label="Đến ngày"
                                value={
                                    draftEndDate
                                }
                                active={
                                    draftType ===
                                    "CUSTOM" &&
                                    activeDateField ===
                                    "END"
                                }
                                onPress={
                                    handleOpenEndDate
                                }
                            />
                        </View>

                        {!!validationMessage && (
                            <View className="mt-2 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2.5">
                                <Text className="text-xs leading-5 text-danger">
                                    {
                                        validationMessage
                                    }
                                </Text>
                            </View>
                        )}

                        {activeDateField &&
                            Platform.OS === "ios" && (
                                <View className="mt-3 overflow-hidden rounded-2xl border border-border bg-white">
                                    {/* Đầu lịch */}
                                    <View className="flex-row items-center gap-2 border-b border-border bg-background px-3 py-3">
                                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky">
                                            <CalendarDays
                                                size={17}
                                                color="#2F416D"
                                            />
                                        </View>

                                        <View className="flex-1">
                                            <Text className="text-[11px] text-text-secondary">
                                                {activeDateField ===
                                                    "START"
                                                    ? "Đang chọn ngày bắt đầu"
                                                    : "Đang chọn ngày kết thúc"}
                                            </Text>

                                            <Text className="mt-0.5 text-sm font-semibold text-text">
                                                {formatPickerDate(
                                                    pickerValue,
                                                )}
                                            </Text>
                                        </View>

                                        <Pressable
                                            onPress={() => {
                                                setActiveDateField(
                                                    null,
                                                );
                                            }}
                                            hitSlop={8}
                                            className="h-8 w-8 items-center justify-center rounded-lg bg-white"
                                        >
                                            <X
                                                size={16}
                                                color="#64748B"
                                            />
                                        </Pressable>
                                    </View>

                                    {/* Lịch iOS */}
                                    <View className="bg-white px-1 py-1">
                                        <DateTimePicker
                                            value={pickerValue}
                                            mode="date"
                                            display="inline"
                                            maximumDate={new Date()}
                                            minimumDate={
                                                activeDateField ===
                                                    "END" &&
                                                    draftStartDate
                                                    ? parseDateString(
                                                        draftStartDate,
                                                    )
                                                    : undefined
                                            }
                                            onChange={
                                                handleDateChange
                                            }
                                            locale="vi-VN"
                                            themeVariant="light"
                                            accentColor="#2F416D"
                                            style={{
                                                height: 330,
                                            }}
                                        />
                                    </View>

                                    {/* Nút xác nhận */}
                                    <View className="flex-row gap-2 border-t border-border bg-background px-3 py-3">
                                        <Pressable
                                            onPress={() => {
                                                setActiveDateField(
                                                    null,
                                                );
                                            }}
                                            className="flex-1 items-center rounded-xl border border-border bg-white py-2.5 active:bg-cream"
                                        >
                                            <Text className="text-sm font-medium text-text-secondary">
                                                Hủy
                                            </Text>
                                        </Pressable>

                                        <Pressable
                                            onPress={() => {
                                                setActiveDateField(
                                                    null,
                                                );
                                            }}
                                            className="flex-[1.4] items-center rounded-xl bg-primary py-2.5 active:opacity-85"
                                        >
                                            <Text className="text-sm font-semibold text-white">
                                                Xác nhận ngày
                                            </Text>
                                        </Pressable>
                                    </View>
                                </View>
                            )}
                    </ScrollView>

                    {/* Android date picker */}
                    {activeDateField &&
                        Platform.OS ===
                        "android" && (
                            <DateTimePicker
                                value={
                                    pickerValue
                                }
                                mode="date"
                                display="default"
                                maximumDate={
                                    new Date()
                                }
                                onChange={
                                    handleDateChange
                                }
                            />
                        )}

                    {/* Footer */}
                    <View className="flex-row gap-2 border-t border-border pt-3">
                        <Pressable
                            onPress={
                                handleReset
                            }
                            className="flex-1 items-center rounded-xl border border-border bg-white py-3 active:bg-background"
                        >
                            <Text className="text-sm font-medium text-text-secondary">
                                Đặt lại
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={
                                handleApply
                            }
                            className="flex-[1.5] items-center rounded-xl bg-primary py-3 active:opacity-85"
                        >
                            <Text className="text-sm font-semibold text-white">
                                Áp dụng
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

type SectionHeaderProps = {
    title: string;
    description: string;
};

function SectionHeader({
    title,
    description,
}: SectionHeaderProps) {
    return (
        <View className="mb-2 mt-3">
            <Text className="text-sm font-semibold text-text">
                {title}
            </Text>

            <Text className="mt-0.5 text-[11px] text-text-secondary">
                {description}
            </Text>
        </View>
    );
}

type PresetOptionProps = {
    label: string;
    description: string;

    active: boolean;
    showDivider: boolean;

    onPress: () => void;
};

function PresetOption({
    label,
    description,
    active,
    showDivider,
    onPress,
}: PresetOptionProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-2 bg-white px-3 py-3 active:bg-background ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text
                    className={`text-sm ${active
                        ? "font-semibold text-primary"
                        : "font-medium text-text"
                        }`}
                >
                    {label}
                </Text>

                <Text className="mt-0.5 text-[11px] leading-4 text-text-secondary">
                    {description}
                </Text>
            </View>

            <View
                className={`h-5 w-5 items-center justify-center rounded-full border ${active
                    ? "border-primary bg-primary"
                    : "border-border bg-white"
                    }`}
            >
                {active && (
                    <Check
                        size={13}
                        color="#FFFFFF"
                        strokeWidth={3}
                    />
                )}
            </View>
        </Pressable>
    );
}

type DateInputProps = {
    label: string;

    value: string | null;

    active: boolean;

    onPress: () => void;
};

function DateInput({
    label,
    value,
    active,
    onPress,
}: DateInputProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-2 rounded-lg px-1 py-2 ${active
                ? "bg-primary/5"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                <CalendarDays
                    size={17}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text
                    className={`mt-0.5 text-sm ${value
                        ? "font-medium text-text"
                        : "font-normal text-text-secondary"
                        }`}
                >
                    {value
                        ? formatDate(
                            value,
                        )
                        : "Chọn ngày"}
                </Text>
            </View>

            <ChevronRight
                size={17}
                color="#94A3B8"
            />
        </Pressable>
    );
}

function calculatePresetRange(
    type: Exclude<
        BookingDateFilter,
        "CUSTOM"
    >,
): {
    startDate: string | null;
    endDate: string | null;
} {
    const today =
        startOfDay(new Date());

    if (type === "ALL") {
        return {
            startDate: null,
            endDate: null,
        };
    }

    if (type === "TODAY") {
        const date =
            formatDateForStorage(
                today,
            );

        return {
            startDate: date,
            endDate: date,
        };
    }

    if (
        type === "LAST_7_DAYS"
    ) {
        const start =
            addDays(today, -6);

        return {
            startDate:
                formatDateForStorage(
                    start,
                ),
            endDate:
                formatDateForStorage(
                    today,
                ),
        };
    }

    if (
        type === "LAST_30_DAYS"
    ) {
        const start =
            addDays(today, -29);

        return {
            startDate:
                formatDateForStorage(
                    start,
                ),
            endDate:
                formatDateForStorage(
                    today,
                ),
        };
    }

    if (
        type === "THIS_MONTH"
    ) {
        const start =
            new Date(
                today.getFullYear(),
                today.getMonth(),
                1,
            );

        return {
            startDate:
                formatDateForStorage(
                    start,
                ),
            endDate:
                formatDateForStorage(
                    today,
                ),
        };
    }

    if (
        type === "LAST_MONTH"
    ) {
        const start =
            new Date(
                today.getFullYear(),
                today.getMonth() -
                1,
                1,
            );

        const end =
            new Date(
                today.getFullYear(),
                today.getMonth(),
                0,
            );

        return {
            startDate:
                formatDateForStorage(
                    start,
                ),
            endDate:
                formatDateForStorage(
                    end,
                ),
        };
    }

    if (
        type === "THIS_QUARTER"
    ) {
        const quarterStartMonth =
            Math.floor(
                today.getMonth() / 3,
            ) * 3;

        const start =
            new Date(
                today.getFullYear(),
                quarterStartMonth,
                1,
            );

        return {
            startDate:
                formatDateForStorage(
                    start,
                ),
            endDate:
                formatDateForStorage(
                    today,
                ),
        };
    }

    const start =
        new Date(
            today.getFullYear(),
            0,
            1,
        );

    return {
        startDate:
            formatDateForStorage(
                start,
            ),
        endDate:
            formatDateForStorage(
                today,
            ),
    };
}

function getPickerValue(
    field: DateField,
    startDate: string | null,
    endDate: string | null,
) {
    if (
        field === "START" &&
        startDate
    ) {
        return parseDateString(
            startDate,
        );
    }

    if (
        field === "END" &&
        endDate
    ) {
        return parseDateString(
            endDate,
        );
    }

    return new Date();
}

function compareDateStrings(
    first: string,
    second: string,
) {
    return first.localeCompare(
        second,
    );
}

function parseDateString(
    value: string,
) {
    const [
        year,
        month,
        day,
    ] = value
        .split("-")
        .map(Number);

    return new Date(
        year,
        month - 1,
        day,
    );
}

function formatDateForStorage(
    value: Date,
) {
    const year =
        value.getFullYear();

    const month =
        String(
            value.getMonth() + 1,
        ).padStart(2, "0");

    const day =
        String(
            value.getDate(),
        ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(
    value: string,
) {
    return parseDateString(
        value,
    ).toLocaleDateString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}

function startOfDay(
    value: Date,
) {
    const result =
        new Date(value);

    result.setHours(
        0,
        0,
        0,
        0,
    );

    return result;
}

function addDays(
    value: Date,
    amount: number,
) {
    const result =
        new Date(value);

    result.setDate(
        result.getDate() +
        amount,
    );

    return result;
}


function formatPickerDate(
    value: Date,
) {
    const result =
        value.toLocaleDateString(
            "vi-VN",
            {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            },
        );

    return (
        result.charAt(0).toUpperCase() +
        result.slice(1)
    );
}
