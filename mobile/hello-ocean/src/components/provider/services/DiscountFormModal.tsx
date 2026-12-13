import DateTimePicker, {
    type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import {
    CalendarDays,
    Clock3,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    createPackageDiscount,
    updatePackageDiscount,
    type DiscountScope,
    type DiscountType,
    type PackageDiscount,
    type PackageDiscountPayload,
    type ProviderServicePackage,
} from "../../../api/ServiceApi";

import {
    formatDateVN,
    formatTimeVN,
    parseLocalDateTime,
    toLocalDateTimeWithTime,
} from "../../../utils/serviceFormat";

type Props = {
    visible: boolean;
    serviceId: number;
    packages: ProviderServicePackage[];
    // null = tạo mới, có giá trị = đang sửa
    editing: PackageDiscount | null;
    onClose: () => void;
    onSaved: () => void;
};

type PickerField =
    | "start"
    | "end"
    | null;

function addDays(
    date: Date,
    days: number,
) {
    const next =
        new Date(date);

    next.setDate(
        next.getDate() + days,
    );

        return next;
}

// Đang chọn NGÀY hay GIỜ
type PickerMode =
    | "date"
    | "time";

function addHours(
    date: Date,
    hours: number,
) {
    const next =
        new Date(date);

    next.setHours(
        next.getHours() + hours,
    );

    return next;
}

function startOfDay(
    date: Date,
) {
    const next =
        new Date(date);

    next.setHours(0, 0, 0, 0);

    return next;
}

// Bắt đầu mặc định: làm tròn lên mốc 30 phút kế tiếp
function getDefaultStart() {
    const next =
        new Date();

    next.setSeconds(0, 0);

    next.setMinutes(
        next.getMinutes() < 30
            ? 30
            : 60,
    );

    return next;
}

// Kết thúc mặc định: 23:59 của ngày sau 7 ngày
function getDefaultEnd(
    start: Date,
) {
    const next =
        addDays(start, 7);

    next.setHours(23, 59, 0, 0);

    return next;
}

// Lấy NGÀY từ picked, giữ GIỜ PHÚT của base
function mergeDate(
    base: Date,
    picked: Date,
) {
    const next =
        new Date(base);

    next.setFullYear(
        picked.getFullYear(),
        picked.getMonth(),
        picked.getDate(),
    );

    return next;
}

// Lấy GIỜ PHÚT từ picked, giữ NGÀY của base
function mergeTime(
    base: Date,
    picked: Date,
) {
    const next =
        new Date(base);

    next.setHours(
        picked.getHours(),
        picked.getMinutes(),
        0,
        0,
    );

    return next;
}

export default function DiscountFormModal({
    visible,
    serviceId,
    packages,
    editing,
    onClose,
    onSaved,
}: Props) {
    const [scope, setScope] =
        useState<DiscountScope>("SERVICE");

    const [packageId, setPackageId] =
        useState<number | null>(null);

    const [discountType, setDiscountType] =
        useState<DiscountType>("PERCENT");

    const [valueText, setValueText] =
        useState("");

    const [startDate, setStartDate] =
        useState<Date>(
            getDefaultStart(),
        );

    const [endDate, setEndDate] =
        useState<Date>(() =>
            getDefaultEnd(
                getDefaultStart(),
            ),
        );

    const [isActive, setIsActive] =
        useState(true);

    const [pickerField, setPickerField] =
        useState<PickerField>(null);

    const [pickerMode, setPickerMode] =
        useState<PickerMode>("date");

    const [saving, setSaving] =
        useState(false);

    // Mỗi lần mở form thì nạp lại dữ liệu
    useEffect(() => {
        if (!visible) {
            return;
        }

        if (editing) {
            setScope(editing.scope);
            setPackageId(
                editing.packageId ?? null,
            );
            setDiscountType(
                editing.discountType,
            );
            setValueText(
                String(editing.value ?? ""),
            );
            setStartDate(
                parseLocalDateTime(
                    editing.startAt,
                ) ?? new Date(),
            );
            setEndDate(
                parseLocalDateTime(
                    editing.endAt,
                ) ?? addDays(new Date(), 7),
            );
            setIsActive(
                editing.isActive !== false,
            );
        } else {
            setScope("SERVICE");
            setPackageId(
                packages[0]?.packageId ??
                    null,
            );
            setDiscountType("PERCENT");
            setValueText("");
            const start =
                getDefaultStart();

            setStartDate(start);
            setEndDate(
                getDefaultEnd(start),
            );
            setIsActive(true);
        }

        setPickerField(null);
    }, [visible, editing, packages]);

    // Mở picker: field = bắt đầu/kết thúc, mode = ngày/giờ
    const openPicker = (
        field: "start" | "end",
        mode: PickerMode,
    ) => {
        setPickerField(field);
        setPickerMode(mode);
    };

    const handleDateChange = (
        event: DateTimePickerEvent,
        selected?: Date,
    ) => {
        const field =
            pickerField;

        const mode =
            pickerMode;

        // Android: hộp thoại tự đóng sau khi chọn
        if (
            Platform.OS === "android"
        ) {
            setPickerField(null);
        }

        if (
            event.type ===
                "dismissed" ||
            !selected ||
            !field
        ) {
            return;
        }

        const current =
            field === "start"
                ? startDate
                : endDate;

        // Chọn ngày thì giữ giờ cũ, chọn giờ thì giữ ngày cũ
        const next =
            mode === "date"
                ? mergeDate(
                    current,
                    selected,
                )
                : mergeTime(
                    current,
                    selected,
                );

        if (field === "start") {
            setStartDate(next);

            // Kết thúc phải sau bắt đầu: tự đẩy kết thúc lên 1 giờ
            if (endDate <= next) {
                setEndDate(
                    addHours(next, 1),
                );
            }
        } else {
            setEndDate(next);
        }
    };
    
    const handleSubmit =
        async () => {
            const value =
                Number(
                    valueText.replace(
                        ",",
                        ".",
                    ),
                );

            if (
                scope === "PACKAGE" &&
                !packageId
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng chọn gói dịch vụ.",
                );
                return;
            }

            if (
                !Number.isFinite(value) ||
                value <= 0
            ) {
                Alert.alert(
                    "Giá trị chưa đúng",
                    "Giá trị giảm phải lớn hơn 0.",
                );
                return;
            }

            if (
                discountType ===
                    "PERCENT" &&
                value > 100
            ) {
                Alert.alert(
                    "Giá trị chưa đúng",
                    "Phần trăm giảm không được vượt quá 100%.",
                );
                return;
            }

            // Gửi đúng giờ phút đã chọn, không ép 00:00 / 23:59
            const startAt =
                toLocalDateTimeWithTime(
                    startDate,
                );

            const endAt =
                toLocalDateTimeWithTime(
                    endDate,
                );

            // Cùng định dạng nên so sánh chuỗi được
            if (endAt <= startAt) {
                Alert.alert(
                    "Thời gian chưa đúng",
                    "Thời gian kết thúc phải sau thời gian bắt đầu.",
                );
                return;
            }

            const payload: PackageDiscountPayload = {
                packageId:
                    scope === "PACKAGE"
                        ? packageId
                        : null,
                serviceId:
                    scope === "SERVICE"
                        ? serviceId
                        : null,
                scope,
                discountType,
                value,
                startAt,
                endAt,
                isActive,
            };

            try {
                setSaving(true);

                if (editing) {
                    await updatePackageDiscount(
                        editing.packageDiscountId,
                        payload,
                    );
                } else {
                    await createPackageDiscount(
                        payload,
                    );
                }

                onSaved();
            } catch (error: any) {
                console.error(
                    "SAVE DISCOUNT ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể lưu",
                    error?.response?.data
                        ?.message ??
                        "Không thể lưu giảm giá. Vui lòng thử lại.",
                );
            } finally {
                setSaving(false);
            }
        };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[90%] rounded-t-3xl bg-white">
                    {/* TIÊU ĐỀ */}
                    <View className="flex-row items-center justify-between border-b border-border px-5 py-4">
                        <Text className="text-[16px] font-black text-text">
                            {editing
                                ? "Sửa giảm giá"
                                : "Thêm giảm giá"}
                        </Text>

                        <Pressable
                            onPress={onClose}
                            hitSlop={10}
                            className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]"
                        >
                            <X
                                size={18}
                                color="#2F416D"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            padding: 20,
                            paddingBottom: 32,
                        }}
                    >
                        {/* PHẠM VI */}
                        <Label text="Áp dụng cho" />

                        <View className="mb-4 flex-row gap-2">
                            <Segment
                                label="Toàn dịch vụ"
                                active={
                                    scope ===
                                    "SERVICE"
                                }
                                onPress={() =>
                                    setScope(
                                        "SERVICE",
                                    )
                                }
                            />

                            <Segment
                                label="Một gói"
                                active={
                                    scope ===
                                    "PACKAGE"
                                }
                                onPress={() =>
                                    setScope(
                                        "PACKAGE",
                                    )
                                }
                            />
                        </View>

                        {/* CHỌN GÓI */}
                        {scope === "PACKAGE" ? (
                            <View className="mb-4">
                                <Label text="Chọn gói" />

                                {packages.length ===
                                0 ? (
                                    <Text className="text-[11px] text-red-500">
                                        Dịch vụ chưa có gói nào.
                                    </Text>
                                ) : (
                                    <View className="flex-row flex-wrap gap-2">
                                        {packages.map(
                                            (item) => (
                                                <Segment
                                                    key={
                                                        item.packageId
                                                    }
                                                    label={
                                                        item.name
                                                    }
                                                    active={
                                                        packageId ===
                                                        item.packageId
                                                    }
                                                    onPress={() =>
                                                        setPackageId(
                                                            item.packageId,
                                                        )
                                                    }
                                                />
                                            ),
                                        )}
                                    </View>
                                )}
                            </View>
                        ) : undefined}

                        {/* LOẠI GIẢM */}
                        <Label text="Kiểu giảm" />

                        <View className="mb-4 flex-row gap-2">
                            <Segment
                                label="Phần trăm (%)"
                                active={
                                    discountType ===
                                    "PERCENT"
                                }
                                onPress={() =>
                                    setDiscountType(
                                        "PERCENT",
                                    )
                                }
                            />

                            <Segment
                                label="Số tiền (đ)"
                                active={
                                    discountType ===
                                    "FIXED"
                                }
                                onPress={() =>
                                    setDiscountType(
                                        "FIXED",
                                    )
                                }
                            />
                        </View>

                        {/* GIÁ TRỊ */}
                        <Label
                            text={
                                discountType ===
                                "PERCENT"
                                    ? "Giảm bao nhiêu %"
                                    : "Giảm bao nhiêu tiền"
                            }
                        />

                        <TextInput
                            value={valueText}
                            onChangeText={
                                setValueText
                            }
                            keyboardType="numeric"
                            placeholder={
                                discountType ===
                                "PERCENT"
                                    ? "Ví dụ: 10"
                                    : "Ví dụ: 50000"
                            }
                            placeholderTextColor="#94A3B8"
                            className="mb-4 rounded-xl border border-border bg-white px-3 py-3 text-[13px] text-text"
                        />

                        {/* THỜI GIAN */}
                        <Label text="Thời gian áp dụng" />

                        <DateTimeRow
                            title="Bắt đầu"
                            date={startDate}
                            activeMode={
                                pickerField ===
                                "start"
                                    ? pickerMode
                                    : null
                            }
                            onPressDate={() =>
                                openPicker(
                                    "start",
                                    "date",
                                )
                            }
                            onPressTime={() =>
                                openPicker(
                                    "start",
                                    "time",
                                )
                            }
                        />

                        <DateTimeRow
                            title="Kết thúc"
                            date={endDate}
                            activeMode={
                                pickerField ===
                                "end"
                                    ? pickerMode
                                    : null
                            }
                            onPressDate={() =>
                                openPicker(
                                    "end",
                                    "date",
                                )
                            }
                            onPressTime={() =>
                                openPicker(
                                    "end",
                                    "time",
                                )
                            }
                        />

                        {pickerField ? (
                            <View className="mb-2">
                                <DateTimePicker
                                    // Đổi key để picker vẽ lại khi đổi ngày <-> giờ
                                    key={`${pickerField}-${pickerMode}`}
                                    value={
                                        pickerField ===
                                        "start"
                                            ? startDate
                                            : endDate
                                    }
                                    mode={pickerMode}
                                    display={
                                        Platform.OS ===
                                        "ios"
                                            ? pickerMode ===
                                              "date"
                                                ? "inline"
                                                : "spinner"
                                            : "default"
                                    }
                                    is24Hour
                                    locale="vi-VN"
                                    themeVariant="light"
                                    accentColor="#2F416D"
                                    textColor="#0F172A"
                                    minimumDate={
                                        pickerField ===
                                            "end" &&
                                        pickerMode ===
                                            "date"
                                            ? startOfDay(
                                                startDate,
                                            )
                                            : undefined
                                    }
                                    onChange={
                                        handleDateChange
                                    }
                                />

                                {Platform.OS ===
                                "ios" ? (
                                    <Pressable
                                        onPress={() =>
                                            setPickerField(
                                                null,
                                            )
                                        }
                                        className="mt-2 items-center rounded-xl bg-[#EEF2F7] py-2.5"
                                    >
                                        <Text className="text-[11px] font-bold text-primary">
                                            Xong
                                        </Text>
                                    </Pressable>
                                ) : undefined}
                            </View>
                        ) : undefined}                        

                        {/* BẬT / TẮT */}
                        <View className="mb-6 mt-2 flex-row items-center justify-between rounded-xl border border-border px-3 py-2.5">
                            <View>
                                <Text className="text-[12px] font-bold text-text">
                                    Kích hoạt
                                </Text>
                                <Text className="mt-0.5 text-[9px] text-text-secondary">
                                    Tắt thì khách không thấy giá giảm
                                </Text>
                            </View>

                            <Switch
                                value={isActive}
                                onValueChange={
                                    setIsActive
                                }
                                trackColor={{
                                    true: "#2F416D",
                                    false: "#CBD5E1",
                                }}
                            />
                        </View>

                        {/* NÚT LƯU */}
                        <Pressable
                            onPress={() =>
                                void handleSubmit()
                            }
                            disabled={saving}
                            className={`items-center rounded-2xl py-3.5 ${
                                saving
                                    ? "bg-slate-400"
                                    : "bg-primary"
                            }`}
                        >
                            {saving ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text className="text-[13px] font-black text-white">
                                    {editing
                                        ? "Lưu thay đổi"
                                        : "Tạo giảm giá"}
                                </Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

function Label({
    text,
}: {
    text: string;
}) {
    return (
        <Text className="mb-2 text-[11px] font-bold text-text">
            {text}
        </Text>
    );
}

function Segment({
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
            className={`rounded-xl border px-3 py-2.5 ${
                active
                    ? "border-primary bg-primary"
                    : "border-border bg-white"
            }`}
        >
            <Text
                numberOfLines={1}
                className={`text-[11px] font-bold ${
                    active
                        ? "text-white"
                        : "text-text"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function DateTimeRow({
    title,
    date,
    activeMode,
    onPressDate,
    onPressTime,
}: {
    title: string;
    date: Date;
    activeMode: PickerMode | null;
    onPressDate: () => void;
    onPressTime: () => void;
}) {
    return (
        <View className="mb-2">
            <Text className="mb-1 text-[9px] text-text-secondary">
                {title}
            </Text>

            <View className="flex-row gap-2">
                <Pressable
                    onPress={onPressDate}
                    className={`flex-1 flex-row items-center rounded-xl border px-3 py-2.5 ${
                        activeMode === "date"
                            ? "border-primary bg-[#EEF2F7]"
                            : "border-border bg-white"
                    }`}
                >
                    <CalendarDays
                        size={16}
                        color="#2F416D"
                    />

                    <Text className="ml-2 text-[12px] font-bold text-text">
                        {formatDateVN(date)}
                    </Text>
                </Pressable>

                <Pressable
                    onPress={onPressTime}
                    className={`w-[110px] flex-row items-center rounded-xl border px-3 py-2.5 ${
                        activeMode === "time"
                            ? "border-primary bg-[#EEF2F7]"
                            : "border-border bg-white"
                    }`}
                >
                    <Clock3
                        size={16}
                        color="#2F416D"
                    />

                    <Text className="ml-2 text-[12px] font-bold text-text">
                        {formatTimeVN(date)}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}