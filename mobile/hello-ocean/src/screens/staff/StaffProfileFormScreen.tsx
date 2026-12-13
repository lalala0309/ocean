import {
    ArrowLeft,
    CalendarDays,
    Camera,
    Mail,
    Phone,
    Save,
    UserRound,
} from "lucide-react-native";

import {
    useCallback,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import * as ImagePicker from "expo-image-picker";

import {
    getMyEmployeeProfile,
    updateStaffProfileByAuthId,
    uploadStaffAvatarByAuthId,
    uploadStaffCoverByAuthId,
} from "../../api/ProviderApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import type {
    StaffStackParamList,
} from "../../navigation/types";

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.2:8080"
    ).replace(/\/$/, "");

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffProfileForm"
    >;

type PickedImage = {
    uri: string;
    name: string;
    type: string;
};

type StaffForm = {
    fullName: string;
    email: string;
    phone: string;
    gender: string;
    dateOfBirth: string;

    avatarUrl: string;
    coverUrl: string;
};

export default function StaffProfileFormScreen({
    navigation,
}: Props) {
    const {
        user,
    } = useAuth();

    const [
        form,
        setForm,
    ] = useState<StaffForm>({
        fullName: "",
        email: "",
        phone: "",
        gender: "",
        dateOfBirth: "",
        avatarUrl: "",
        coverUrl: "",
    });

    const [
        avatarFile,
        setAvatarFile,
    ] = useState<PickedImage | null>(
        null,
    );

    const [
        coverFile,
        setCoverFile,
    ] = useState<PickedImage | null>(
        null,
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        saving,
        setSaving,
    ] = useState(false);

    const loadProfile =
        useCallback(async () => {
            try {
                setLoading(true);

                if (!user?.authId) {
                    Alert.alert(
                        "Không thể tải hồ sơ",
                        "Không xác định được tài khoản nhân viên.",
                    );
                    return;
                }

                const data =
                    await getMyEmployeeProfile(
                        Number(
                            user.authId,
                        ),
                    );

                console.log(
                    "STAFF EDIT PROFILE:",
                    data,
                );

                setForm({
                    fullName:
                        data.fullName ??
                        "",
                    email:
                        data.email ??
                        "",
                    phone:
                        data.phone ??
                        "",
                    gender:
                        normalizeGender(
                            data.gender,
                        ),
                    dateOfBirth:
                        normalizeDateInput(
                            data.dateOfBirth,
                        ),
                    avatarUrl:
                        data.avatarUrl ??
                        "",
                    coverUrl:
                        data.coverUrl ??
                        "",
                });

                setAvatarFile(null);
                setCoverFile(null);
            } catch (error: any) {
                Alert.alert(
                    "Không thể tải hồ sơ",
                    getErrorMessage(
                        error,
                    ),
                );
            } finally {
                setLoading(false);
            }
        }, [user?.authId]);

    useFocusEffect(
        useCallback(() => {
            void loadProfile();
        }, [loadProfile]),
    );

    const updateField = (
        key: keyof StaffForm,
        value: string,
    ) => {
        setForm(
            (previous) => ({
                ...previous,
                [key]: value,
            }),
        );
    };

    const pickAvatar =
        async () => {
            const image =
                await pickImage(
                    [1, 1],
                );

            if (!image) {
                return;
            }

            setAvatarFile(image);

            setForm(
                (previous) => ({
                    ...previous,
                    avatarUrl:
                        image.uri,
                }),
            );
        };

    const pickCover =
        async () => {
            const image =
                await pickImage(
                    [16, 9],
                );

            if (!image) {
                return;
            }

            setCoverFile(image);

            setForm(
                (previous) => ({
                    ...previous,
                    coverUrl:
                        image.uri,
                }),
            );
        };

    const handleSave =
        async () => {
            if (!user?.authId) {
                Alert.alert(
                    "Không thể lưu",
                    "Không xác định được tài khoản nhân viên.",
                );
                return;
            }

            if (
                !form.fullName.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập họ và tên.",
                );
                return;
            }

            if (
                !form.email.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập email.",
                );
                return;
            }

            if (
                form.phone.trim() &&
                form.phone.trim()
                    .length < 9
            ) {
                Alert.alert(
                    "Số điện thoại chưa hợp lệ",
                    "Vui lòng kiểm tra lại số điện thoại.",
                );
                return;
            }

            try {
                setSaving(true);

                const authId =
                    Number(
                        user.authId,
                    );

                /*
                 * Cập nhật thông tin cá nhân
                 */
                await updateStaffProfileByAuthId(
                    authId,
                    {
                        fullName:
                            form.fullName.trim(),

                        email:
                            form.email.trim(),

                        phone:
                            form.phone.trim(),

                        gender:
                            toBackendGender(
                                form.gender,
                            ),

                        dateOfBirth:
                            form.dateOfBirth.trim() ||
                            null,
                    },
                );

                /*
                 * Upload avatar nếu Staff đã chọn ảnh mới
                 */
                if (avatarFile) {
                    await uploadStaffAvatarByAuthId(
                        authId,
                        avatarFile,
                    );
                }

                /*
                 * Upload cover nếu Staff đã chọn ảnh mới
                 */
                if (coverFile) {
                    await uploadStaffCoverByAuthId(
                        authId,
                        coverFile,
                    );
                }

                Alert.alert(
                    "Thành công",
                    "Hồ sơ nhân viên đã được cập nhật.",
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
                    "UPDATE STAFF PROFILE ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể cập nhật",
                    getErrorMessage(
                        error,
                    ),
                );
            } finally {
                setSaving(false);
            }
        };

    if (loading) {
        return (
            <SafeAreaView
                edges={["top"]}
                className="flex-1"
                style={{ backgroundColor: "#F5EFEB" }}
            >
                <FormHeader
                    onBack={() =>
                        navigation.goBack()
                    }
                />

                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[11px] text-[#587C8D]">
                        Đang tải hồ sơ...
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    const avatarUri =
        avatarFile?.uri ||
        resolveImageUrl(
            form.avatarUrl,
        );

    const coverUri =
        coverFile?.uri ||
        resolveImageUrl(
            form.coverUrl,
        );

    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1"
                style={{ backgroundColor: "#F5EFEB" }}
        >
            <FormHeader
                onBack={() =>
                    navigation.goBack()
                }
            />

            <ScrollView
                showsVerticalScrollIndicator={
                    false
                }
                style={{ backgroundColor: "#F5EFEB" }}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    paddingBottom: 110,
                }}
            >
                {/* COVER + AVATAR */}
                <View className="px-4 pt-4">
                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <View className="relative">
                            {coverUri ? (
                                <Image
                                    source={{
                                        uri: coverUri,
                                    }}
                                    className="h-[155px] w-full bg-slate-100"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-[155px] w-full items-center justify-center bg-[#CBD9E6]">
                                    <Camera
                                        size={28}
                                        color="#587C8D"
                                    />
                                </View>
                            )}

                            <Pressable
                                disabled={
                                    saving
                                }
                                onPress={() =>
                                    void pickCover()
                                }
                                className="absolute bottom-3 right-3 flex-row items-center rounded-xl bg-[#2F416D]/90 px-3 py-2 active:opacity-80"
                            >
                                <Camera
                                    size={14}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-1.5 text-[10px] font-semibold text-white">
                                    Đổi ảnh bìa
                                </Text>
                            </Pressable>
                        </View>

                        <View className="px-4 pb-4">
                            <View className="-mt-9 flex-row items-end">
                                <View className="relative rounded-[20px] bg-white p-1">
                                    {avatarUri ? (
                                        <Image
                                            source={{
                                                uri: avatarUri,
                                            }}
                                            className="h-[82px] w-[82px] rounded-[16px] bg-slate-100"
                                            resizeMode="cover"
                                        />
                                    ) : (
                                        <View className="h-[82px] w-[82px] items-center justify-center rounded-[16px] bg-[#EEF2F7]">
                                            <UserRound
                                                size={28}
                                                color="#2F416D"
                                            />
                                        </View>
                                    )}

                                    <Pressable
                                        disabled={
                                            saving
                                        }
                                        onPress={() =>
                                            void pickAvatar()
                                        }
                                        className="absolute -bottom-1 -right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#2F416D]"
                                    >
                                        <Camera
                                            size={14}
                                            color="#FFFFFF"
                                        />
                                    </Pressable>
                                </View>

                                <View className="ml-3 flex-1 pb-1">
                                    <Text className="text-[19px] font-bold text-[#2F416D]">
                                        {form.fullName ||
                                            "Nhân viên"}
                                    </Text>

                                    <Text className="mt-1 text-[10px] text-[#587C8D]">
                                        Chỉnh sửa hồ sơ cá nhân
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                {/* PERSONAL */}
                <FormSection
                    title="Thông tin cá nhân"
                    subtitle="Thông tin được hiển thị trong hồ sơ nhân viên"
                >
                    <FormInput
                        label="Họ và tên"
                        value={
                            form.fullName
                        }
                        onChangeText={(
                            value,
                        ) =>
                            updateField(
                                "fullName",
                                value,
                            )
                        }
                        placeholder="Nhập họ và tên"
                        icon={
                            <UserRound
                                size={16}
                                color="#587C8D"
                            />
                        }
                    />

                    <FormInput
                        label="Email"
                        value={
                            form.email
                        }
                        onChangeText={(
                            value,
                        ) =>
                            updateField(
                                "email",
                                value,
                            )
                        }
                        keyboardType="email-address"
                        autoCapitalize="none"
                        placeholder="Nhập email"
                        icon={
                            <Mail
                                size={16}
                                color="#587C8D"
                            />
                        }
                    />

                    <FormInput
                        label="Số điện thoại"
                        value={
                            form.phone
                        }
                        onChangeText={(
                            value,
                        ) =>
                            updateField(
                                "phone",
                                value,
                            )
                        }
                        keyboardType="phone-pad"
                        placeholder="Nhập số điện thoại"
                        icon={
                            <Phone
                                size={16}
                                color="#587C8D"
                            />
                        }
                    />

                    <FormInput
                        label="Ngày sinh"
                        value={
                            form.dateOfBirth
                        }
                        onChangeText={(
                            value,
                        ) =>
                            updateField(
                                "dateOfBirth",
                                value,
                            )
                        }
                        placeholder="YYYY-MM-DD"
                        icon={
                            <CalendarDays
                                size={16}
                                color="#587C8D"
                            />
                        }
                    />

                    {/* GENDER */}
                    <View>
                        <Text className="mb-2 text-[11px] font-semibold text-[#475569]">
                            Giới tính
                        </Text>

                        <View className="flex-row gap-2">
                            {[
                                "Nam",
                                "Nữ",
                                "Khác",
                            ].map(
                                (
                                    gender,
                                ) => {
                                    const active =
                                        form.gender ===
                                        gender;

                                    return (
                                        <Pressable
                                            key={
                                                gender
                                            }
                                            onPress={() =>
                                                updateField(
                                                    "gender",
                                                    gender,
                                                )
                                            }
                                            className={`flex-1 items-center rounded-xl border py-3 ${
                                                active
                                                    ? "border-[#B8CBE0] bg-[#EAF1FA]"
                                                    : "border-[#D9E6F2] bg-[#F8FAFC]"
                                            }`}
                                        >
                                            <Text
                                                className={`text-[11px] font-semibold ${
                                                    active
                                                        ? "text-[#2F416D]"
                                                        : "text-[#587C8D]"
                                                }`}
                                            >
                                                {
                                                    gender
                                                }
                                            </Text>
                                        </Pressable>
                                    );
                                },
                            )}
                        </View>
                    </View>
                </FormSection>

                {/* NOTE */}
                <View className="px-4 pt-3">
                    <View className="rounded-xl border border-[#D9E6F2] bg-[#EEF3F8] px-3 py-3">
                        <Text className="text-[11px] leading-[17px] text-[#587C8D]">
                            Thông tin về mã nhân viên,
                            cửa hàng, trạng thái và ngày
                            vào làm được quản lý bởi nhà
                            cung cấp nên không thể chỉnh
                            sửa tại đây.
                        </Text>
                    </View>
                </View>
            </ScrollView>

            {/* SAVE */}
            <View className="absolute bottom-0 left-0 right-0 border-t border-[#D9E6F2] bg-white px-4 pb-5 pt-3">
                <Pressable
                    disabled={saving}
                    onPress={() =>
                        void handleSave()
                    }
                    className="flex-row items-center justify-center rounded-xl bg-[#2F416D] py-3 active:opacity-85 disabled:opacity-50"
                >
                    {saving ? (
                        <ActivityIndicator
                            size="small"
                            color="#FFFFFF"
                        />
                    ) : (
                        <>
                            <Save
                                size={16}
                                color="#FFFFFF"
                            />

                            <Text className="ml-2 text-[12px] font-bold text-white">
                                Lưu thay đổi
                            </Text>
                        </>
                    )}
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

function FormHeader({
    onBack,
}: {
    onBack: () => void;
}) {
    return (
        <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
            <Pressable
                onPress={onBack}
                className="h-9 w-9 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
            >
                <ArrowLeft
                    size={19}
                    color="#FFFFFF"
                />
            </Pressable>

            <View className="ml-3">
                <Text className="text-[11px] font-medium text-[#CBD9E6]">
                    Hồ sơ nhân viên
                </Text>

                <Text className="mt-0.5 text-[16px] font-bold text-white">
                    Chỉnh sửa hồ sơ
                </Text>
            </View>
        </View>
    );
}

function FormSection({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}) {
    return (
        <View className="px-4 pt-4">
            <Text className="text-[15px] font-bold text-[#2F416D]">
                {title}
            </Text>

            {subtitle && (
                <Text className="mt-1 text-[11px] text-[#64748B]">
                    {subtitle}
                </Text>
            )}

            <View className="mt-3 gap-3 rounded-2xl border border-[#D9E6F2] bg-white p-4">
                {children}
            </View>
        </View>
    );
}

function FormInput({
    label,
    icon,
    ...props
}: React.ComponentProps<
    typeof TextInput
> & {
    label: string;
    icon?: React.ReactNode;
}) {
    return (
        <View>
            <Text className="mb-2 text-[11px] font-semibold text-[#475569]">
                {label}
            </Text>

            <View className="flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-3 min-h-[44px]">
                {icon}

                <TextInput
                    {...props}
                    placeholderTextColor="#94A3B8"
                    className="ml-2 flex-1 py-2.5 text-[12px] text-[#1E293B]"
                />
            </View>
        </View>
    );
}

async function pickImage(
    aspect: [number, number],
): Promise<PickedImage | null> {
    const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
        Alert.alert(
            "Cần quyền truy cập ảnh",
            "Ocean cần quyền truy cập thư viện để chọn ảnh.",
        );

        return null;
    }

    const result =
        await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: aspect,
            quality: 0.85,
        });

    if (result.canceled) {
        return null;
    }

    const asset =
        result.assets[0];

    return {
        uri: asset.uri,
        name:
            asset.fileName ??
            `staff-${Date.now()}.jpg`,
        type:
            asset.mimeType ??
            "image/jpeg",
    };
}

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
        path.startsWith("file://") ||
        path.startsWith("content://") ||
        path.startsWith("http://") ||
        path.startsWith("https://")
    ) {
        return path;
    }

    return `${API_ORIGIN}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
}

function normalizeGender(
    value?: string | null,
) {
    switch (
        String(value ?? "")
            .toUpperCase()
    ) {
        case "MALE":
        case "NAM":
            return "Nam";

        case "FEMALE":
        case "NỮ":
            return "Nữ";

        case "OTHER":
        case "KHÁC":
            return "Khác";

        default:
            return "";
    }
}

function toBackendGender(
    value: string,
) {
    switch (value) {
        case "Nam":
            return "MALE";

        case "Nữ":
            return "FEMALE";

        case "Khác":
            return "OTHER";

        default:
            return null;
    }
}

function normalizeDateInput(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    return String(value)
        .slice(0, 10);
}

function getErrorMessage(
    error: any,
) {
    const data =
        error?.response?.data;

    if (
        typeof data === "string"
    ) {
        return data;
    }

    return (
        data?.message ??
        data?.error ??
        error?.message ??
        "Không thể xử lý yêu cầu."
    );
}