import {
    ArrowLeft,
    Clock3,
    Package,
    RotateCcw,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import ProviderLayout from "../../../layouts/ProviderLayout";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import {
    createPackage,
    getPackageById,
    updatePackage,
} from "../../../api/ServiceApi";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServicePackageForm"
    >;

export default function ProviderServicePackageFormScreen({
    navigation,
    route,
}: Props) {
    const {
        serviceId,
        packageId,
    } = route.params;

    const isEditing =
        packageId != null;

    const [
        name,
        setName,
    ] = useState("");

    const [
        description,
        setDescription,
    ] = useState("");

    const [
        basePrice,
        setBasePrice,
    ] = useState("");

    const [
        durationMinutes,
        setDurationMinutes,
    ] = useState("");

    const [
        unit,
        setUnit,
    ] = useState("");

    const [
        isActive,
        setIsActive,
    ] = useState(true);

    const [
        loading,
        setLoading,
    ] = useState(isEditing);

    const [
        saving,
        setSaving,
    ] = useState(false);

    /*
     * CHỈNH SỬA:
     * lấy package cũ và đổ vào form.
     */
    useEffect(() => {
        if (!packageId) {
            return;
        }

        const loadPackage =
            async () => {
                try {
                    setLoading(true);

                    const data =
                        await getPackageById(
                            packageId,
                        );

                    console.log(
                        "EDIT PACKAGE DATA:",
                        data,
                    );

                    setName(
                        data.name ?? "",
                    );

                    setDescription(
                        data.description ??
                            "",
                    );

                    setBasePrice(
                        data.basePrice != null
                            ? String(
                                  data.basePrice,
                              )
                            : "",
                    );

                    setDurationMinutes(
                        data.durationMinutes !=
                        null
                            ? String(
                                  data.durationMinutes,
                              )
                            : "",
                    );

                    setUnit(
                        data.unit ?? "",
                    );

                    setIsActive(
                        data.isActive !==
                            false,
                    );
                } catch (error) {
                    console.error(
                        "LOAD PACKAGE ERROR:",
                        error,
                    );

                    Alert.alert(
                        "Không thể tải gói",
                        "Không thể tải thông tin gói dịch vụ.",
                        [
                            {
                                text: "Quay lại",
                                onPress: () =>
                                    navigation.goBack(),
                            },
                        ],
                    );
                } finally {
                    setLoading(false);
                }
            };

        void loadPackage();
    }, [
        packageId,
        navigation,
    ]);

    const resetForm = () => {
        /*
         * Web:
         * add → làm trắng form.
         *
         * edit → nút Hủy quay lại.
         */
        if (isEditing) {
            navigation.goBack();
            return;
        }

        setName("");
        setDescription("");
        setBasePrice("");
        setDurationMinutes("");
        setUnit("");
        setIsActive(true);
    };

    const handleSave =
        async () => {
            const trimmedName =
                name.trim();

            const price =
                Number(basePrice);

            const duration =
                durationMinutes.trim()
                    ? Number(
                          durationMinutes,
                      )
                    : 0;

            if (!trimmedName) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập tên gói.",
                );

                return;
            }

            if (
                !basePrice.trim() ||
                !Number.isFinite(price) ||
                price < 0
            ) {
                Alert.alert(
                    "Giá không hợp lệ",
                    "Vui lòng nhập giá gói hợp lệ.",
                );

                return;
            }

            if (
                durationMinutes.trim() &&
                (!Number.isInteger(
                    duration,
                ) ||
                    duration < 0)
            ) {
                Alert.alert(
                    "Thời lượng không hợp lệ",
                    "Thời lượng phải là số nguyên từ 0 trở lên.",
                );

                return;
            }

            const payload = {
                serviceId,

                name:
                    trimmedName,

                description:
                    description.trim(),

                basePrice:
                    price,

                durationMinutes:
                    duration,

                unit:
                    unit.trim(),

                isActive,
            };

            console.log(
                "PACKAGE PAYLOAD:",
                payload,
            );

            try {
                setSaving(true);

                if (
                    isEditing &&
                    packageId
                ) {
                    await updatePackage(
                        packageId,
                        payload,
                    );
                } else {
                    await createPackage(
                        payload,
                    );
                }

                Alert.alert(
                    "Thành công",
                    isEditing
                        ? "Đã cập nhật gói dịch vụ."
                        : "Đã thêm gói dịch vụ.",
                    [
                        {
                            text: "OK",
                            onPress: () =>
                                navigation.goBack(),
                        },
                    ],
                );
            } catch (error: any) {
                console.error(
                    "SAVE PACKAGE ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể lưu",
                    error?.response?.data
                        ?.message ??
                        (isEditing
                            ? "Không thể cập nhật gói dịch vụ."
                            : "Không thể thêm gói dịch vụ."),
                );
            } finally {
                setSaving(false);
            }
        };

    if (loading) {
        return (
            <ProviderLayout>
                <Header
                    title={
                        isEditing
                            ? "Cập nhật gói"
                            : "Thêm gói mới"
                    }
                    onBack={() =>
                        navigation.goBack()
                    }
                />

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[11px] text-text-secondary">
                        Đang tải thông tin gói...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    return (
        <ProviderLayout>
            <KeyboardAvoidingView
                className="flex-1"
                behavior={
                    Platform.OS ===
                    "ios"
                        ? "padding"
                        : undefined
                }
            >
                <Header
                    title={
                        isEditing
                            ? "Cập nhật gói"
                            : "Thêm gói mới"
                    }
                    onBack={() =>
                        navigation.goBack()
                    }
                />

                <ScrollView
                    className="flex-1 bg-[#F5EFEB]"
                    showsVerticalScrollIndicator={
                        false
                    }
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingBottom: 36,
                    }}
                >
                    {/* FORM CARD */}
                    <View className="px-5 pt-5">
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            {/* FORM HEADER */}
                            <View className="flex-row items-center border-b border-border px-4 py-3.5">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                    <Package
                                        size={19}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[13px] font-bold text-text">
                                        {isEditing
                                            ? "Cập nhật gói"
                                            : "Thêm gói mới"}
                                    </Text>

                                    <Text className="mt-0.5 text-[9px] text-text-secondary">
                                        Thiết lập thông tin và giá của gói dịch vụ
                                    </Text>
                                </View>
                            </View>

                            <View className="p-4">
                                {/* TÊN */}
                                <FieldLabel
                                    label="Tên gói"
                                    required
                                />

                                <TextInput
                                    value={
                                        name
                                    }
                                    onChangeText={
                                        setName
                                    }
                                    placeholder="Gói cơ bản, Gói nâng cao..."
                                    placeholderTextColor="#94A3B8"
                                    className="h-11 rounded-xl border border-border bg-[#F8FAFC] px-3.5 text-[12px] text-text"
                                />

                                {/* GIÁ + ĐƠN VỊ */}
                                <View className="mt-4 flex-row gap-3">
                                    <View className="flex-1">
                                        <FieldLabel
                                            label="Giá (đ)"
                                            required
                                        />

                                        <TextInput
                                            value={
                                                basePrice
                                            }
                                            onChangeText={(
                                                value,
                                            ) =>
                                                setBasePrice(
                                                    value.replace(
                                                        /[^0-9]/g,
                                                        "",
                                                    ),
                                                )
                                            }
                                            placeholder="150000"
                                            placeholderTextColor="#94A3B8"
                                            keyboardType="numeric"
                                            className="h-11 rounded-xl border border-border bg-[#F8FAFC] px-3.5 text-[12px] text-text"
                                        />
                                    </View>

                                    <View className="flex-1">
                                        <FieldLabel label="Đơn vị" />

                                        <TextInput
                                            value={
                                                unit
                                            }
                                            onChangeText={
                                                setUnit
                                            }
                                            placeholder="lần, giờ, buổi..."
                                            placeholderTextColor="#94A3B8"
                                            className="h-11 rounded-xl border border-border bg-[#F8FAFC] px-3.5 text-[12px] text-text"
                                        />
                                    </View>
                                </View>

                                {/* THỜI LƯỢNG */}
                                <View className="mt-4">
                                    <FieldLabel label="Thời lượng" />

                                    <View className="flex-row items-center rounded-xl border border-border bg-[#F8FAFC] px-3.5">
                                        <Clock3
                                            size={16}
                                            color="#587C8D"
                                        />

                                        <TextInput
                                            value={
                                                durationMinutes
                                            }
                                            onChangeText={(
                                                value,
                                            ) =>
                                                setDurationMinutes(
                                                    value.replace(
                                                        /[^0-9]/g,
                                                        "",
                                                    ),
                                                )
                                            }
                                            placeholder="60"
                                            placeholderTextColor="#94A3B8"
                                            keyboardType="numeric"
                                            className="ml-2 h-11 flex-1 text-[12px] text-text"
                                        />

                                        <Text className="text-[10px] font-semibold text-text-secondary">
                                            phút
                                        </Text>
                                    </View>
                                </View>

                                {/* TRẠNG THÁI */}
                                <View className="mt-4">
                                    <FieldLabel label="Trạng thái" />

                                    <View className="flex-row items-center justify-between rounded-xl border border-border bg-[#F8FAFC] px-3.5 py-2.5">
                                        <View className="flex-1">
                                            <Text
                                                className={`
                                                    text-[11px]
                                                    font-bold
                                                    ${
                                                        isActive
                                                            ? "text-emerald-600"
                                                            : "text-slate-500"
                                                    }
                                                `}
                                            >
                                                {isActive
                                                    ? "Đang hoạt động"
                                                    : "Tạm dừng"}
                                            </Text>

                                            <Text className="mt-0.5 text-[9px] text-text-secondary">
                                                {isActive
                                                    ? "Khách hàng có thể chọn gói này."
                                                    : "Gói tạm thời không được sử dụng."}
                                            </Text>
                                        </View>

                                        <Switch
                                            value={
                                                isActive
                                            }
                                            onValueChange={
                                                setIsActive
                                            }
                                            trackColor={{
                                                false:
                                                    "#CBD5E1",
                                                true:
                                                    "#587C8D",
                                            }}
                                            thumbColor="#FFFFFF"
                                        />
                                    </View>
                                </View>

                                {/* MÔ TẢ */}
                                <View className="mt-4">
                                    <FieldLabel label="Mô tả gói" />

                                    <TextInput
                                        value={
                                            description
                                        }
                                        onChangeText={
                                            setDescription
                                        }
                                        placeholder="Quyền lợi, nội dung bao gồm..."
                                        placeholderTextColor="#94A3B8"
                                        multiline
                                        textAlignVertical="top"
                                        className="min-h-[90px] rounded-xl border border-border bg-[#F8FAFC] px-3.5 py-3 text-[12px] leading-5 text-text"
                                    />
                                </View>

                                {/* ACTIONS */}
                                <View className="mt-5 flex-row gap-3 border-t border-border pt-4">
                                    <Pressable
                                        disabled={
                                            saving
                                        }
                                        onPress={
                                            resetForm
                                        }
                                        className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-border bg-white active:bg-[#F5EFEB]"
                                    >
                                        {!isEditing && (
                                            <RotateCcw
                                                size={15}
                                                color="#587C8D"
                                            />
                                        )}

                                        <Text className="ml-1.5 text-[11px] font-semibold text-[#587C8D]">
                                            {isEditing
                                                ? "Hủy bỏ"
                                                : "Làm mới"}
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        disabled={
                                            saving
                                        }
                                        onPress={() =>
                                            void handleSave()
                                        }
                                        className={`
                                            h-11
                                            flex-[1.35]
                                            items-center
                                            justify-center
                                            rounded-xl
                                            ${
                                                saving
                                                    ? "bg-slate-400"
                                                    : "bg-primary active:opacity-85"
                                            }
                                        `}
                                    >
                                        {saving ? (
                                            <ActivityIndicator
                                                size="small"
                                                color="#FFFFFF"
                                            />
                                        ) : (
                                            <Text className="text-[11px] font-bold text-white">
                                                {isEditing
                                                    ? "Cập nhật gói"
                                                    : "Thêm gói"}
                                            </Text>
                                        )}
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </ProviderLayout>
    );
}

function Header({
    title,
    onBack,
}: {
    title: string;
    onBack: () => void;
}) {
    return (
        <View className="flex-row items-center bg-primary px-4 py-3">
            <Pressable
                onPress={onBack}
                className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
            >
                <ArrowLeft
                    size={21}
                    color="#FFFFFF"
                />
            </Pressable>

            <View className="ml-3 flex-1">
                <Text className="text-[10px] font-semibold text-[#CBD9E6]">
                    Gói dịch vụ
                </Text>

                <Text className="mt-0.5 text-[17px] font-black text-white">
                    {title}
                </Text>
            </View>
        </View>
    );
}

function FieldLabel({
    label,
    required = false,
}: {
    label: string;
    required?: boolean;
}) {
    return (
        <View className="mb-1.5 flex-row items-center">
            <Text className="text-[11px] font-bold text-text">
                {label}
            </Text>

            {required && (
                <Text className="ml-1 text-red-500">
                    *
                </Text>
            )}
        </View>
    );
}