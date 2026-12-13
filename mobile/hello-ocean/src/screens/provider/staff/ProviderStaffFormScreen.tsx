import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ArrowLeft,
    CalendarDays,
    Check,
    Eye,
    EyeOff,
    Mail,
    Phone,
    UserRound,
    Camera,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";

import DateTimePicker, {
    DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    createProviderEmployee,
    getProviderEmployees,
    updateProviderEmployee,
    uploadStaffAvatarByAuthId,
    type ProviderEmployee,
} from "../../../api/ProviderApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderStaffForm"
    >;

type Gender =
    | ""
    | "Nam"
    | "Nữ"
    | "Khác";

export default function ProviderStaffFormScreen({
    navigation,
    route,
}: Props) {
    const {
        user,
    } = useAuth();

    const [
        showDatePicker,
        setShowDatePicker,
    ] = useState(false);

    const [
        tempDate,
        setTempDate,
    ] = useState<Date>(
        new Date(2000, 0, 1),
    );

    const {
        mode,
        employeeId,
    } = route.params;

    const isEdit =
        mode === "edit";

    const [
        currentEmployee,
        setCurrentEmployee,
    ] = useState<ProviderEmployee | null>(
        null,
    );

    const [
        selectedAvatar,
        setSelectedAvatar,
    ] = useState<{
        uri: string;
        name: string;
        type: string;
    } | null>(null);

    const [
        fullName,
        setFullName,
    ] = useState("");

    const [
        email,
        setEmail,
    ] = useState("");

    const [
        phone,
        setPhone,
    ] = useState("");

    const [
        dateOfBirth,
        setDateOfBirth,
    ] = useState("");

    const [
        gender,
        setGender,
    ] = useState<Gender>("");

    const [
        password,
        setPassword,
    ] = useState("");

    const [
        showPassword,
        setShowPassword,
    ] = useState(false);

    const [
        loading,
        setLoading,
    ] = useState(isEdit);

    const [
        submitting,
        setSubmitting,
    ] = useState(false);

    useEffect(() => {
        const providerUserId =
            user?.authId;

        if (
            !isEdit ||
            !employeeId ||
            !providerUserId
        ) {
            return;
        }

        const loadEmployee =
            async () => {
                try {
                    setLoading(true);

                    const employees =
                        await getProviderEmployees(
                            providerUserId,
                        );

                    const selected =
                        employees.find(
                            (item) =>
                                item.employeeId ===
                                employeeId,
                        ) ?? null;

                    if (!selected) {
                        Alert.alert(
                            "Không tìm thấy",
                            "Không tìm thấy thông tin nhân viên.",
                            [
                                {
                                    text: "Quay lại",
                                    onPress: () =>
                                        navigation.goBack(),
                                },
                            ],
                        );

                        return;
                    }

                    setCurrentEmployee(
                        selected,
                    );

                    setFullName(
                        selected.fullName ??
                            selected.displayName ??
                            selected.name ??
                            "",
                    );

                    setEmail(
                        selected.email ??
                            "",
                    );

                    setPhone(
                        selected.phone ??
                            "",
                    );

                    setDateOfBirth(
                        selected.dateOfBirth ??
                            "",
                    );

                    setGender(
                        normalizeGender(
                            selected.gender,
                        ),
                    );
                } catch (error) {
                    console.error(
                        "LOAD EMPLOYEE FORM ERROR:",
                        error,
                    );

                    Alert.alert(
                        "Không thể tải dữ liệu",
                        "Đã xảy ra lỗi khi tải thông tin nhân viên.",
                    );
                } finally {
                    setLoading(false);
                }
            };

        void loadEmployee();
    }, [
        employeeId,
        isEdit,
        navigation,
        user?.authId,
    ]);

    const handlePickAvatar =
        async () => {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                Alert.alert(
                    "Cần quyền truy cập",
                    "Vui lòng cho phép ứng dụng truy cập thư viện ảnh.",
                );
                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: [
                        "images",
                    ],
                    allowsEditing: true,
                    aspect: [1, 1],
                    quality: 0.8,
                });

            if (result.canceled) {
                return;
            }

            const asset =
                result.assets[0];

            const extension =
                asset.uri
                    .split(".")
                    .pop()
                    ?.toLowerCase() ??
                "jpg";

            setSelectedAvatar({
                uri: asset.uri,

                name:
                    asset.fileName ??
                    `staff-avatar.${extension}`,

                type:
                    asset.mimeType ??
                    (extension === "png"
                        ? "image/png"
                        : "image/jpeg"),
            });
        };

    const handleSubmit =
        async () => {
            const normalizedName =
                fullName.trim();

            const normalizedEmail =
                email.trim();

            const normalizedPhone =
                phone.trim();

            const normalizedDate =
                dateOfBirth.trim();

            if (!normalizedName) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập họ và tên.",
                );
                return;
            }

            if (!normalizedEmail) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập email.",
                );
                return;
            }

            if (!normalizedPhone) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập số điện thoại.",
                );
                return;
            }

            if (!normalizedDate) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập ngày sinh.",
                );
                return;
            }

            if (!gender) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng chọn giới tính.",
                );
                return;
            }

            if (
                !isEdit &&
                !password.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập mật khẩu cho nhân viên.",
                );
                return;
            }

            if (!user?.authId) {
                Alert.alert(
                    "Không thể thực hiện",
                    "Không xác định được tài khoản nhà cung cấp.",
                );
                return;
            }

            try {
                setSubmitting(true);

                if (isEdit) {
                    if (!employeeId) {
                        return;
                    }

                    await updateProviderEmployee(
                        employeeId,
                        {
                            fullName:
                                normalizedName,
                            email:
                                normalizedEmail,
                            phone:
                                normalizedPhone,
                            dateOfBirth:
                                normalizedDate,
                            gender,
                        },
                    );

                    if (
                        selectedAvatar &&
                        currentEmployee?.userId
                    ) {
                        await uploadStaffAvatarByAuthId(
                            currentEmployee.userId,
                            selectedAvatar,
                        );
                    }

                    Alert.alert(
                        "Thành công",
                        "Đã cập nhật thông tin nhân viên.",
                        [
                            {
                                text: "OK",
                                onPress: () =>
                                    navigation.goBack(),
                            },
                        ],
                    );

                    return;
                }

                const savedEmployee =
                    await createProviderEmployee(
                        user.authId,
                        {
                            fullName: normalizedName,
                            email: normalizedEmail,
                            phone: normalizedPhone,
                            password: password.trim(),
                            dateOfBirth: normalizedDate,
                            gender,
                        },
                    );

                if (
                    selectedAvatar &&
                    savedEmployee?.userId
                ) {
                    await uploadStaffAvatarByAuthId(
                        savedEmployee.userId,
                        selectedAvatar,
                    );
                }

                Alert.alert(
                    "Thành công",
                    "Đã thêm nhân viên mới.",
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
                    "SAVE PROVIDER EMPLOYEE ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể lưu",
                    error?.response?.data
                        ?.message ??
                        "Đã xảy ra lỗi khi lưu thông tin nhân viên.",
                );
            } finally {
                setSubmitting(false);
            }
        };

    if (loading) {
        return (
            <ProviderLayout>
                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#475569]">
                        Đang tải thông tin nhân viên...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    return (
        <ProviderLayout>
            {/* HEADER RIÊNG CHO FORM */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
                >
                    <ArrowLeft
                        size={20}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[19px] font-semibold text-white">
                        {isEdit
                            ? "Chỉnh sửa nhân viên"
                            : "Thêm nhân viên"}
                    </Text>

                    <Text className="mt-0.5 text-[10px] text-[#CBD9E6]">
                        {isEdit
                            ? currentEmployee?.fullName ??
                              "Thông tin nhân viên"
                            : "Tạo tài khoản nhân viên mới"}
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
            >
                <View className="rounded-xl border border-[#D9E6F2] bg-white p-3.5">
                    <SectionTitle
                        icon={
                            <UserRound
                                size={18}
                                color="#2F416D"
                            />
                        }
                        title="Thông tin nhân viên"
                    />

                    <View className="mb-2 mt-3 items-center">
                        <Pressable
                            onPress={() =>
                                void handlePickAvatar()
                            }
                            className="relative"
                        >
                            {selectedAvatar ? (
                                <Image
                                    source={{
                                        uri: selectedAvatar.uri,
                                    }}
                                    className="h-20 w-20 rounded-full bg-[#EEF2F7]"
                                    resizeMode="cover"
                                />
                            ) : currentEmployee?.avatarUrl ? (
                                <Image
                                    source={{
                                        uri: resolveFileUrl(
                                            currentEmployee.avatarUrl,
                                        ),
                                    }}
                                    className="h-20 w-20 rounded-full bg-[#EEF2F7]"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-20 w-20 items-center justify-center rounded-full bg-[#EEF2F7]">
                                    <UserRound
                                        size={27}
                                        color="#587C8D"
                                    />
                                </View>
                            )}

                            <View className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#2F416D]">
                                <Camera
                                    size={14}
                                    color="#FFFFFF"
                                />
                            </View>
                        </Pressable>

                        <Text className="mt-2 text-[11px] font-medium text-[#475569]">
                            Chạm để chọn ảnh đại diện
                        </Text>
                    </View>

                    <FormField
                        label="Họ và tên"
                        required
                    >
                        <TextInput
                            value={fullName}
                            onChangeText={setFullName}
                            placeholder="Nhập họ và tên"
                            placeholderTextColor="#64748B"
                            className="h-11 rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3 text-[12px] text-[#1E293B]"
                        />
                    </FormField>

                    <FormField
                        label="Email"
                        required
                    >
                        <View className="h-11 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3">
                            <Mail
                                size={15}
                                color="#587C8D"
                            />

                            <TextInput
                                value={email}
                                onChangeText={
                                    setEmail
                                }
                                autoCapitalize="none"
                                keyboardType="email-address"
                                placeholder="example@email.com"
                                placeholderTextColor="#64748B"
                                className="ml-2 flex-1 text-[12px] text-[#1E293B]"
                            />
                        </View>
                    </FormField>

                    <FormField
                        label="Số điện thoại"
                        required
                    >
                        <View className="h-11 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3">
                            <Phone
                                size={15}
                                color="#587C8D"
                            />

                            <TextInput
                                value={phone}
                                onChangeText={
                                    setPhone
                                }
                                keyboardType="phone-pad"
                                placeholder="Nhập số điện thoại"
                                placeholderTextColor="#64748B"
                                className="ml-2 flex-1 text-[12px] text-[#1E293B]"
                            />
                        </View>
                    </FormField>

                    <FormField
                        label="Ngày sinh"
                        required
                    >
                        <Pressable
                            onPress={() =>
                                setShowDatePicker(true)
                            }
                            className="h-11 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3"
                        >
                            <CalendarDays
                                size={15}
                                color="#587C8D"
                            />

                            <Text
                                className={`ml-2 flex-1 text-[12px] ${
                                    dateOfBirth
                                        ? "text-[#1E293B]"
                                        : "text-[#64748B]"
                                }`}
                            >
                                {dateOfBirth
                                    ? formatDisplayDate(
                                        dateOfBirth,
                                    )
                                    : "Chọn ngày sinh"}
                            </Text>
                        </Pressable>

                        {showDatePicker && (
                            <DateTimePicker
                                value={
                                    dateOfBirth
                                        ? new Date(
                                            `${dateOfBirth}T00:00:00`,
                                        )
                                        : new Date(
                                            2000,
                                            0,
                                            1,
                                        )
                                }
                                mode="date"
                                display="spinner"
                                maximumDate={new Date()}
                                onChange={(
                                    event:
                                        DateTimePickerEvent,
                                    selectedDate?: Date,
                                ) => {
                                    setShowDatePicker(
                                        false,
                                    );

                                    if (
                                        event.type ===
                                            "dismissed" ||
                                        !selectedDate
                                    ) {
                                        return;
                                    }

                                    setDateOfBirth(
                                        formatDateForApi(
                                            selectedDate,
                                        ),
                                    );
                                }}
                            />
                        )}
                    </FormField>

                    <FormField
                        label="Giới tính"
                        required
                    >
                        <View className="flex-row gap-2">
                            <GenderButton
                                label="Nam"
                                value="Nam"
                                selected={
                                    gender ===
                                    "Nam"
                                }
                                onPress={() =>
                                    setGender(
                                        "Nam",
                                    )
                                }
                            />

                            <GenderButton
                                label="Nữ"
                                value="Nữ"
                                selected={
                                    gender ===
                                    "Nữ"
                                }
                                onPress={() =>
                                    setGender(
                                        "Nữ",
                                    )
                                }
                            />

                            <GenderButton
                                label="Khác"
                                value="Khác"
                                selected={
                                    gender ===
                                    "Khác"
                                }
                                onPress={() =>
                                    setGender(
                                        "Khác",
                                    )
                                }
                            />
                        </View>
                    </FormField>

                    {!isEdit && (
                        <FormField
                            label="Mật khẩu"
                            required
                        >
                            <View className="h-11 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3">
                                <TextInput
                                    value={
                                        password
                                    }
                                    onChangeText={
                                        setPassword
                                    }
                                    secureTextEntry={
                                        !showPassword
                                    }
                                    placeholder="Nhập mật khẩu"
                                    placeholderTextColor="#64748B"
                                    className="flex-1 text-[12px] text-[#1E293B]"
                                />

                                <Pressable
                                    onPress={() =>
                                        setShowPassword(
                                            (value) =>
                                                !value,
                                        )
                                    }
                                    className="ml-2 p-1"
                                >
                                    {showPassword ? (
                                        <EyeOff
                                            size={17}
                                            color="#587C8D"
                                        />
                                    ) : (
                                        <Eye
                                            size={17}
                                            color="#587C8D"
                                        />
                                    )}
                                </Pressable>
                            </View>
                        </FormField>
                    )}
                </View>

                <View className="mt-4 flex-row gap-2.5">
                    <Pressable
                        disabled={submitting}
                        onPress={() =>
                            navigation.goBack()
                        }
                        className="h-11 flex-1 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                    >
                        <Text className="text-[11px] font-semibold text-[#475569]">
                            Hủy
                        </Text>
                    </Pressable>
                    <Pressable
                        disabled={submitting}
                        onPress={() =>
                            void handleSubmit()
                        }
                        className={`h-11 flex-[1.5] flex-row items-center justify-center rounded-xl ${
                            submitting
                                ? "bg-slate-400"
                                : "bg-[#2F416D]"
                        }`}
                    >
                        {submitting ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <>
                                <Check
                                    size={17}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-2 text-[12px] font-semibold text-white">
                                    {isEdit
                                        ? "Lưu thay đổi"
                                        : "Thêm nhân viên"}
                                </Text>
                            </>
                        )}
                    </Pressable>

                </View>
            </ScrollView>

            <Modal
                visible={showDatePicker}
                transparent
                animationType="fade"
                onRequestClose={() =>
                    setShowDatePicker(false)
                }
            >
                <View className="flex-1 justify-end bg-black/30">
                    <Pressable
                        className="flex-1"
                        onPress={() =>
                            setShowDatePicker(false)
                        }
                    />

                    <View className="rounded-t-2xl bg-white px-5 pb-8 pt-5">
                        {/* HEADER */}
                        <View className="mb-3 flex-row items-center justify-between">
                            <Pressable
                                onPress={() =>
                                    setShowDatePicker(false)
                                }
                                className="px-2 py-2"
                            >
                                <Text className="text-[13px] font-semibold text-[#64748B]">
                                    Hủy
                                </Text>
                            </Pressable>

                            <Text className="text-[16px] font-bold text-[#2F416D]">
                                Chọn ngày sinh
                            </Text>

                            <Pressable
                                onPress={() => {
                                    setDateOfBirth(
                                        formatDateForApi(
                                            tempDate,
                                        ),
                                    );

                                    setShowDatePicker(false);
                                }}
                                className="px-2 py-2"
                            >
                                <Text className="text-[13px] font-bold text-[#2F416D]">
                                    Xong
                                </Text>
                            </Pressable>
                        </View>

                        {/* SPINNER */}
                        <DateTimePicker
                            value={tempDate}
                            mode="date"
                            display="spinner"
                            maximumDate={new Date()}
                            locale="vi-VN"
                            themeVariant="light"
                            textColor="#1E293B"
                            onChange={(
                                _event,
                                selectedDate,
                            ) => {
                                if (selectedDate) {
                                    setTempDate(
                                        selectedDate,
                                    );
                                }
                            }}
                            style={{
                                width: "100%",
                                height: 200,
                            }}
                        />

                        <Text className="mt-2 text-center text-[11px] text-[#64748B]">
                            Vuốt lên hoặc xuống để chọn ngày, tháng và năm
                        </Text>
                    </View>
                </View>
            </Modal>
        </ProviderLayout>
    );
}

function FormField({
    label,
    required = false,
    children,
}: {
    label: string;
    required?: boolean;
    children: React.ReactNode;
}) {
    return (
        <View className="mt-3">
            <Text className="mb-1.5 text-[12px] font-semibold text-[#2F416D]">
                {label}

                {required && (
                    <Text className="text-red-500">
                        {" "}*
                    </Text>
                )}
            </Text>

            {children}
        </View>
    );
}

function SectionTitle({
    icon,
    title,
}: {
    icon: React.ReactNode;
    title: string;
}) {
    return (
        <View className="mb-2 flex-row items-center">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7]">
                {icon}
            </View>

            <Text className="ml-2.5 text-[14px] font-semibold text-[#2F416D]">
                {title}
            </Text>
        </View>
    );
}

function GenderButton({
    label,
    selected,
    onPress,
}: {
    label: string;
    value: Gender;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`h-10 flex-1 items-center justify-center rounded-xl border ${
                selected
                    ? "border-[#2F416D] bg-[#EEF2F7]"
                    : "border-[#D9E6F2] bg-white"
            }`}
        >
            <Text
                className={`text-[12px] font-semibold ${
                    selected
                        ? "text-[#2F416D]"
                        : "text-[#475569]"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function normalizeGender(
    value?: string | null,
): Gender {
    if (!value) {
        return "";
    }

    const normalized =
        value
            .trim()
            .toLowerCase();

    if (
        normalized === "nam" ||
        normalized === "male"
    ) {
        return "Nam";
    }

    if (
        normalized === "nữ" ||
        normalized === "nu" ||
        normalized === "female"
    ) {
        return "Nữ";
    }

    if (
        normalized === "khác" ||
        normalized === "khac" ||
        normalized === "other"
    ) {
        return "Khác";
    }

    return "";
}

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.7:8080"
    ).replace(
        /\/$/,
        "",
    );

function resolveFileUrl(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    if (
        value.startsWith("http://") ||
        value.startsWith("https://")
    ) {
        return value;
    }

    return `${API_ORIGIN}${
        value.startsWith("/")
            ? ""
            : "/"
    }${value}`;
}

function formatDateForApi(
    date: Date,
) {
    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1,
        ).padStart(
            2,
            "0",
        );

    const day =
        String(
            date.getDate(),
        ).padStart(
            2,
            "0",
        );

    return `${year}-${month}-${day}`;
}

function formatDisplayDate(
    value: string,
) {
    const [
        year,
        month,
        day,
    ] = value.split("-");

    if (
        !year ||
        !month ||
        !day
    ) {
        return value;
    }

    return `${day}/${month}/${year}`;
}