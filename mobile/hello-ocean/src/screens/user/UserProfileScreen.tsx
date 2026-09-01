import * as ImagePicker from "expo-image-picker";

import {
    ArrowLeft,
    Camera,
    Check,
    Clock,
    Eye,
    EyeOff,
    Mail,
    Phone,
} from "lucide-react-native";

import {
    useEffect,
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
    TouchableOpacity,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getProfile,
    updateProfile,
    uploadAvatar,
    uploadCover,
} from "../../api/UserApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";

const DEFAULT_COVER =
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200";

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserProfileDetail"
    >;

export default function UserProfileScreen({
    navigation,
}: Props) {
    const {
        user,
        accessToken,
        logout,
        updateUser,
    } = useAuth();

    const authUser =
        user as any;

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        saving,
        setSaving,
    ] =
        useState(false);

    const [
        isEditing,
        setIsEditing,
    ] =
        useState(false);

    const [
        showPhone,
        setShowPhone,
    ] =
        useState(false);

    const [
        isGoogleAccount,
        setIsGoogleAccount,
    ] =
        useState(false);

    const [
        avatarFile,
        setAvatarFile,
    ] =
        useState<any>(
            null,
        );

    const [
        coverFile,
        setCoverFile,
    ] =
        useState<any>(
            null,
        );

    const [
        userData,
        setUserData,
    ] =
        useState<any>({
            full_name:
                "",

            email:
                "",

            avatar_url:
                DEFAULT_AVATAR,

            cover_url:
                DEFAULT_COVER,

            phone:
                "",

            gender:
                "",

            date_of_birth:
                "",

            created_at:
                "",
        });

    const [
        basicForm,
        setBasicForm,
    ] =
        useState<any>({
            full_name:
                "",

            email:
                "",

            phone:
                "",

            gender:
                "",

            date_of_birth:
                "",
        });

    const mapGender = (
        gender?: string,
    ) => {
        if (!gender) {
            return "";
        }

        const map:
            Record<
                string,
                string
            > = {
            MALE:
                "Nam",

            FEMALE:
                "Nữ",

            OTHER:
                "Khác",

            Nam:
                "Nam",

            Nữ:
                "Nữ",

            Khác:
                "Khác",
        };

        return (
            map[
                gender
            ] ||
            ""
        );
    };

    const getImageUrl = (
        url?: string,
        fallback?: string,
    ) => {
        if (!url) {
            return fallback;
        }

        if (
            url.startsWith(
                "http",
            ) ||
            url.startsWith(
                "file:",
            )
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    const formatPhone = (
        phone: string,
    ) => {
        if (!phone) {
            return "Chưa cập nhật";
        }

        if (
            showPhone
        ) {
            return phone;
        }

        if (
            phone.length >=
            7
        ) {
            return `${phone.slice(
                0,
                4,
            )}***${phone.slice(
                -3,
            )}`;
        }

        return phone;
    };

    useEffect(() => {
        if (
            !accessToken
        ) {
            setLoading(
                false,
            );

            return;
        }

        void loadProfile();
    }, [
        accessToken,
    ]);

    const loadProfile =
        async () => {
            try {
                setLoading(
                    true,
                );

                if (
                    !accessToken
                ) {
                    return;
                }

                const savedName =
                    authUser
                        ?.fullName ??
                    authUser
                        ?.name ??
                    "";

                const savedEmail =
                    authUser
                        ?.email ??
                    "";

                const savedAvatar =
                    authUser
                        ?.avatarUrl ??
                    authUser
                        ?.avatar ??
                    "";

                setIsGoogleAccount(
                    savedAvatar
                        ?.includes(
                            "googleusercontent.com",
                        ) ??
                        false,
                );

                const data =
                    await getProfile(
                        accessToken,
                    );

                const updated =
                    {
                        full_name:
                            data
                                ?.fullName ||
                            savedName ||
                            "Người dùng",

                        email:
                            data
                                ?.email ||
                            savedEmail ||
                            "",

                        avatar_url:
                            data
                                ?.avatarUrl ||
                            savedAvatar ||
                            DEFAULT_AVATAR,

                        cover_url:
                            data
                                ?.coverUrl ||
                            DEFAULT_COVER,

                        phone:
                            data
                                ?.phone ||
                            "",

                        gender:
                            mapGender(
                                data
                                    ?.gender,
                            ),

                        date_of_birth:
                            data
                                ?.dateOfBirth ||
                            "",

                        created_at:
                            data
                                ?.createdAt
                                ? new Date(
                                      data.createdAt,
                                  ).toLocaleDateString(
                                      "vi-VN",
                                  )
                                : "Chưa xác định",
                    };

                setUserData(
                    updated,
                );

                setBasicForm({
                    full_name:
                        updated
                            .full_name,

                    email:
                        updated
                            .email,

                    phone:
                        updated
                            .phone,

                    gender:
                        updated
                            .gender,

                    date_of_birth:
                        updated
                            .date_of_birth,
                });
            } catch (
                error: any
            ) {
                console.log(
                    "LOAD PROFILE ERROR:",
                    error
                        ?.response
                        ?.data ||
                        error
                            ?.message,
                );

                if (
                    error
                        ?.response
                        ?.status ===
                        401 ||
                    error
                        ?.response
                        ?.status ===
                        403
                ) {
                    Alert.alert(
                        "Phiên đăng nhập hết hạn",
                        "Vui lòng đăng nhập lại.",
                    );

                    await logout();

                    return;
                }

                Alert.alert(
                    "Lỗi",
                    "Không thể tải thông tin cá nhân.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    const pickImage =
        async (
            type:
                | "avatar"
                | "cover",
        ) => {
            if (
                type ===
                    "avatar" &&
                isGoogleAccount
            ) {
                Alert.alert(
                    "Thông báo",
                    "Tài khoản Google không thể thay đổi ảnh đại diện.",
                );

                return;
            }

            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (
                !permission
                    .granted
            ) {
                Alert.alert(
                    "Thông báo",
                    "Ocean cần quyền truy cập thư viện ảnh.",
                );

                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync(
                    {
                        mediaTypes:
                            [
                                "images",
                            ],

                        allowsEditing:
                            true,

                        aspect:
                            type ===
                            "avatar"
                                ? [
                                      1,
                                      1,
                                  ]
                                : [
                                      16,
                                      9,
                                  ],

                        quality:
                            0.8,
                    },
                );

            if (
                result
                    .canceled
            ) {
                return;
            }

            const asset =
                result
                    .assets[0];

            const file =
                {
                    uri:
                        asset
                            .uri,

                    name:
                        asset
                            .fileName ||
                        `${type}-${Date.now()}.jpg`,

                    type:
                        asset
                            .mimeType ||
                        "image/jpeg",
                };

            if (
                type ===
                "avatar"
            ) {
                setAvatarFile(
                    file,
                );

                setUserData(
                    (
                        prev: any,
                    ) => ({
                        ...prev,

                        avatar_url:
                            asset
                                .uri,
                    }),
                );
            } else {
                setCoverFile(
                    file,
                );

                setUserData(
                    (
                        prev: any,
                    ) => ({
                        ...prev,

                        cover_url:
                            asset
                                .uri,
                    }),
                );
            }
        };

    const handleSaveBasicInfo =
        async () => {
            try {
                setSaving(
                    true,
                );

                if (
                    !accessToken
                ) {
                    Alert.alert(
                        "Thông báo",
                        "Phiên đăng nhập không hợp lệ.",
                    );

                    return;
                }

                const payload:
                    any = {};

                if (
                    !isGoogleAccount
                ) {
                    if (
                        basicForm
                            .full_name
                    ) {
                        payload.fullName =
                            basicForm.full_name;
                    }

                    if (
                        basicForm
                            .email
                    ) {
                        payload.email =
                            basicForm.email;
                    }
                }

                if (
                    basicForm
                        .phone
                ) {
                    payload.phone =
                        basicForm.phone;
                }

                if (
                    basicForm
                        .gender
                ) {
                    payload.gender =
                        basicForm.gender;
                }

                if (
                    basicForm
                        .date_of_birth
                ) {
                    payload.dateOfBirth =
                        basicForm.date_of_birth;
                }

                const data =
                    await updateProfile(
                        accessToken,
                        payload,
                    );

                let avatarResult:
                    any =
                    null;

                let coverResult:
                    any =
                    null;

                if (
                    avatarFile
                ) {
                    avatarResult =
                        await uploadAvatar(
                            accessToken,
                            avatarFile,
                        );
                }

                if (
                    coverFile
                ) {
                    coverResult =
                        await uploadCover(
                            accessToken,
                            coverFile,
                        );
                }

                const finalAvatar =
                    avatarResult
                        ?.avatarUrl ||
                    data
                        ?.avatarUrl ||
                    userData
                        .avatar_url;

                const finalCover =
                    coverResult
                        ?.coverUrl ||
                    data
                        ?.coverUrl ||
                    userData
                        .cover_url;

                const updated =
                    {
                        full_name:
                            data
                                ?.fullName ||
                            basicForm
                                .full_name,

                        email:
                            data
                                ?.email ||
                            basicForm
                                .email,

                        phone:
                            data
                                ?.phone ||
                            basicForm
                                .phone,

                        gender:
                            mapGender(
                                data
                                    ?.gender ||
                                    basicForm
                                        .gender,
                            ),

                        date_of_birth:
                            data
                                ?.dateOfBirth ||
                            basicForm
                                .date_of_birth,

                        avatar_url:
                            finalAvatar,

                        cover_url:
                            finalCover,

                        created_at:
                            userData
                                .created_at,
                    };

                setUserData(
                    updated,
                );

                await updateUser({
                    fullName:
                        updated
                            .full_name,

                    email:
                        updated
                            .email,

                    avatarUrl:
                        finalAvatar,
                } as any);

                setAvatarFile(
                    null,
                );

                setCoverFile(
                    null,
                );

                setIsEditing(
                    false,
                );

                Alert.alert(
                    "Thành công",
                    "Đã cập nhật thông tin cá nhân.",
                );
            } catch (
                error: any
            ) {
                console.log(
                    "UPDATE PROFILE ERROR:",
                    error
                        ?.response
                        ?.data ||
                        error
                            ?.message,
                );

                if (
                    error
                        ?.response
                        ?.status ===
                        401 ||
                    error
                        ?.response
                        ?.status ===
                        403
                ) {
                    Alert.alert(
                        "Phiên đăng nhập hết hạn",
                        "Vui lòng đăng nhập lại.",
                    );

                    await logout();

                    return;
                }

                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.error ||
                        error
                            ?.response
                            ?.data
                            ?.message ||
                        "Cập nhật thất bại.",
                );
            } finally {
                setSaving(
                    false,
                );
            }
        };

    if (
        !accessToken &&
        loading
    ) {
        return (
            <UserLayout
                backgroundColor="#F8FAFC"
                keyboardAvoiding={false}
            >
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-textSecondary">
                        Đang kiểm tra phiên đăng nhập...
                    </Text>
                </View>
            </UserLayout>
        );
    }

    if (
        loading
    ) {
        return (
            <UserLayout
                backgroundColor="#F8FAFC"
                keyboardAvoiding={false}
            >
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-textSecondary">
                        Đang tải hồ sơ...
                    </Text>
                </View>
            </UserLayout>
        );
    }

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
        >
            <View className="flex-1 bg-background">
                <View className="h-14 flex-row items-center border-b border-slate-200 bg-white px-3">
                    <Pressable
                        onPress={() =>
                            navigation.navigate(
                                "UserTabs",
                                {
                                    openProfileDrawer:
                                        true,
                                },
                            )
                        }
                        hitSlop={10}
                        className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB]"
                    >
                        <ArrowLeft
                            size={20}
                            color="#2F416D"
                        />
                    </Pressable>

                    <View className="ml-3 flex-1">
                        <Text className="text-[15px] font-black text-[#172033]">
                            Hồ sơ cá nhân
                        </Text>

                        <Text className="mt-0.5 text-[9px] text-[#587C8D]">
                            Thông tin tài khoản của bạn
                        </Text>
                    </View>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingBottom:
                            30,
                    }}
                >
                    <View className="relative">
                        <Image
                            source={{
                                uri:
                                    getImageUrl(
                                        userData
                                            .cover_url,
                                        DEFAULT_COVER,
                                    ) ||
                                    DEFAULT_COVER,
                            }}
                            className="h-52 w-full"
                            resizeMode="cover"
                        />

                        <TouchableOpacity
                            onPress={() =>
                                void pickImage(
                                    "cover",
                                )
                            }
                            className="absolute bottom-3 right-4 flex-row items-center rounded-xl bg-black/50 px-3 py-2"
                        >
                            <Camera
                                size={15}
                                color="#FFFFFF"
                            />

                            <Text className="ml-2 text-xs font-semibold text-white">
                                Đổi ảnh bìa
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <View className="-mt-12 px-4">
                        <View className="rounded-2xl border border-border bg-white px-4 pb-5 shadow-sm">
                            <View className="-mt-12 items-center">
                                <View className="relative">
                                    <Image
                                        source={{
                                            uri:
                                                getImageUrl(
                                                    userData
                                                        .avatar_url,
                                                    DEFAULT_AVATAR,
                                                ) ||
                                                DEFAULT_AVATAR,
                                        }}
                                        className="h-24 w-24 rounded-full border-4 border-white"
                                    />

                                    {isEditing &&
                                        !isGoogleAccount && (
                                            <TouchableOpacity
                                                onPress={() =>
                                                    void pickImage(
                                                        "avatar",
                                                    )
                                                }
                                                className="absolute bottom-0 right-0 rounded-full bg-[#587C8D] p-2"
                                            >
                                                <Camera
                                                    size={14}
                                                    color="#FFFFFF"
                                                />
                                            </TouchableOpacity>
                                        )}
                                </View>

                                {!isEditing && (
                                    <>
                                        <Text className="mt-3 text-xl font-bold text-text">
                                            {
                                                userData
                                                    .full_name
                                            }
                                        </Text>

                                        {isGoogleAccount && (
                                            <Text className="mt-1 text-xs text-amber-600">
                                                Tài khoản Google
                                            </Text>
                                        )}
                                    </>
                                )}
                            </View>

                            {!isEditing ? (
                                <View className="mt-5">
                                    <InfoItem
                                        title="Email"
                                        value={
                                            userData
                                                .email
                                        }
                                        icon={
                                            <Mail
                                                size={17}
                                                color="#587C8D"
                                            />
                                        }
                                    />

                                    <View className="mb-3 rounded-xl bg-slate-50 p-3">
                                        <Text className="mb-2 text-xs text-textSecondary">
                                            Số điện thoại
                                        </Text>

                                        <View className="flex-row items-center">
                                            <Phone
                                                size={17}
                                                color="#587C8D"
                                            />

                                            <Text className="ml-3 flex-1 font-semibold text-text">
                                                {formatPhone(
                                                    userData
                                                        .phone,
                                                )}
                                            </Text>

                                            <TouchableOpacity
                                                onPress={() =>
                                                    setShowPhone(
                                                        (
                                                            current,
                                                        ) =>
                                                            !current,
                                                    )
                                                }
                                            >
                                                {showPhone ? (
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
                                            </TouchableOpacity>
                                        </View>
                                    </View>

                                    <View className="flex-row gap-3">
                                        <SmallInfo
                                            title="Giới tính"
                                            value={
                                                userData
                                                    .gender ||
                                                "Chưa cập nhật"
                                            }
                                        />

                                        <SmallInfo
                                            title="Ngày sinh"
                                            value={
                                                userData
                                                    .date_of_birth ||
                                                "Chưa cập nhật"
                                            }
                                        />
                                    </View>

                                    <View className="mt-4 flex-row items-center justify-center">
                                        <Clock
                                            size={14}
                                            color="#64748B"
                                        />

                                        <Text className="ml-2 text-xs text-textSecondary">
                                            Tham gia:{" "}
                                            {
                                                userData
                                                    .created_at
                                            }
                                        </Text>
                                    </View>

                                    <TouchableOpacity
                                        onPress={() => {
                                            setBasicForm({
                                                full_name:
                                                    userData
                                                        .full_name,

                                                email:
                                                    userData
                                                        .email,

                                                phone:
                                                    userData
                                                        .phone,

                                                gender:
                                                    userData
                                                        .gender,

                                                date_of_birth:
                                                    userData
                                                        .date_of_birth,
                                            });

                                            setIsEditing(
                                                true,
                                            );
                                        }}
                                        className="mt-5 items-center rounded-xl bg-[#587C8D] py-3"
                                    >
                                        <Text className="font-bold text-white">
                                            Chỉnh sửa thông tin cá nhân
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <EditProfileForm
                                    form={
                                        basicForm
                                    }
                                    setForm={
                                        setBasicForm
                                    }
                                    isGoogle={
                                        isGoogleAccount
                                    }
                                    loading={
                                        saving
                                    }
                                    onCancel={() =>
                                        setIsEditing(
                                            false,
                                        )
                                    }
                                    onSave={() =>
                                        void handleSaveBasicInfo()
                                    }
                                />
                            )}
                        </View>
                    </View>
                </ScrollView>
            </View>
        </UserLayout>
    );
}

function InfoItem({
    title,
    value,
    icon,
}: any) {
    return (
        <View className="mb-3 rounded-xl bg-slate-50 p-3">
            <Text className="mb-2 text-xs text-textSecondary">
                {title}
            </Text>

            <View className="flex-row items-center">
                {icon}

                <Text
                    numberOfLines={1}
                    className="ml-3 flex-1 font-semibold text-text"
                >
                    {value ||
                        "Chưa cập nhật"}
                </Text>
            </View>
        </View>
    );
}

function SmallInfo({
    title,
    value,
}: any) {
    return (
        <View className="flex-1 rounded-xl bg-slate-50 p-3">
            <Text className="text-xs text-textSecondary">
                {title}
            </Text>

            <Text className="mt-1 text-center font-semibold text-text">
                {value}
            </Text>
        </View>
    );
}

function FormInput({
    title,
    ...props
}: any) {
    return (
        <View className="mt-4">
            <Text className="mb-2 text-xs font-bold text-[#587C8D]">
                {title}
            </Text>

            <TextInput
                {...props}
                className="rounded-xl border border-border bg-slate-50 px-3 py-3 text-text"
                placeholderTextColor="#94A3B8"
            />
        </View>
    );
}

function EditProfileForm({
    form,
    setForm,
    isGoogle,
    loading,
    onCancel,
    onSave,
}: any) {
    return (
        <View className="mt-5">
            <Text className="mb-3 text-base font-bold text-[#587C8D]">
                Chỉnh sửa thông tin
            </Text>

            {isGoogle && (
                <Text className="mb-3 text-xs leading-5 text-amber-600">
                    Tài khoản Google không thể thay đổi tên, email và ảnh đại diện.
                </Text>
            )}

            <FormInput
                title="Họ và tên"
                value={
                    form.full_name
                }
                editable={
                    !isGoogle
                }
                onChangeText={(
                    value: string,
                ) =>
                    setForm({
                        ...form,

                        full_name:
                            value,
                    })
                }
            />

            <FormInput
                title="Email"
                value={
                    form.email
                }
                editable={
                    !isGoogle
                }
                keyboardType="email-address"
                autoCapitalize="none"
                onChangeText={(
                    value: string,
                ) =>
                    setForm({
                        ...form,

                        email:
                            value,
                    })
                }
            />

            <FormInput
                title="Số điện thoại"
                value={
                    form.phone
                }
                keyboardType="phone-pad"
                onChangeText={(
                    value: string,
                ) =>
                    setForm({
                        ...form,

                        phone:
                            value,
                    })
                }
            />

            <Text className="mb-2 mt-4 text-xs font-bold text-[#587C8D]">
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
                    ) => (
                        <Pressable
                            key={
                                gender
                            }
                            onPress={() =>
                                setForm({
                                    ...form,

                                    gender,
                                })
                            }
                            className={`flex-1 items-center rounded-xl border py-3 ${
                                form.gender ===
                                gender
                                    ? "border-[#2F416D] bg-[#2F416D]"
                                    : "border-border bg-slate-50"
                            }`}
                        >
                            <Text
                                className={
                                    form.gender ===
                                    gender
                                        ? "font-semibold text-white"
                                        : "font-semibold text-text"
                                }
                            >
                                {gender}
                            </Text>
                        </Pressable>
                    ),
                )}
            </View>

            <FormInput
                title="Ngày sinh"
                value={
                    form.date_of_birth
                }
                placeholder="YYYY-MM-DD"
                onChangeText={(
                    value: string,
                ) =>
                    setForm({
                        ...form,

                        date_of_birth:
                            value,
                    })
                }
            />

            <View className="mt-6 flex-row gap-3">
                <TouchableOpacity
                    disabled={
                        loading
                    }
                    onPress={
                        onCancel
                    }
                    className="flex-1 items-center rounded-xl border border-[#587C8D] py-3"
                >
                    <Text className="font-bold text-[#587C8D]">
                        Hủy
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    disabled={
                        loading
                    }
                    onPress={
                        onSave
                    }
                    className="flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D] py-3"
                >
                    {loading ? (
                        <ActivityIndicator
                            color="#FFFFFF"
                        />
                    ) : (
                        <>
                            <Check
                                size={16}
                                color="#FFFFFF"
                            />

                            <Text className="ml-2 font-bold text-white">
                                Lưu lại
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}