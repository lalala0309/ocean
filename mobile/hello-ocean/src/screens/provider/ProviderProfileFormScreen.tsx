import {
    ArrowLeft,
    ChevronDown,
    Save,
    Store,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import * as ImagePicker from "expo-image-picker";

import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import ProviderLayout from "../../layouts/ProviderLayout";
import AreaSelectModal from "../../components/provider/AreaSelectModal";
import type { AreaOption } from "../../components/provider/AreaSelectModal";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import {
    getProviderProfile,
    updateProviderProfile,
    uploadProviderAvatar,
    uploadProviderCover,
} from "../../api/ProviderApi";

import {
    updateOwnerInfo,
} from "../../api/AuthApi";

import type {
    ProviderStackParamList,
} from "../../navigation/types";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderProfileForm"
    >;

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.7:8080"
    ).replace(/\/$/, "");

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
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

export default function ProviderProfileFormScreen({
    navigation,
}: Props) {
    const {
        user,
    } = useAuth();

    const [
        shopName,
        setShopName,
    ] = useState("");

    const [
        shopPhone,
        setShopPhone,
    ] = useState("");

    const [
        description,
        setDescription,
    ] = useState("");

    const [
        addressDetail,
        setAddressDetail,
    ] = useState("");

    const [
        provinceCode,
        setProvinceCode,
    ] = useState("");

    const [
        communeCode,
        setCommuneCode,
    ] = useState("");

    // ===== Danh sách tỉnh / xã cho ô chọn =====
    const [provinces, setProvinces] =
        useState<AreaOption[]>([]);

    const [communes, setCommunes] =
        useState<AreaOption[]>([]);

    const [loadingCommunes, setLoadingCommunes] =
        useState(false);

    const [areaPicker, setAreaPicker] =
        useState<"province" | "commune" | null>(null);

    useEffect(() => {
        getAllProvinces()
            .then((data) =>
                setProvinces(Array.isArray(data) ? data : []),
            )
            .catch((caught) =>
                console.log("LOAD PROVINCES ERROR:", caught),
            );
    }, []);

    useEffect(() => {
        if (!provinceCode) {
            setCommunes([]);
            return;
        }

        let cancelled = false;

        setLoadingCommunes(true);

        getCommunesByProvince(provinceCode)
            .then((data) => {
                if (!cancelled) setCommunes(data);
            })
            .catch((caught) =>
                console.log("LOAD COMMUNES ERROR:", caught),
            )
            .finally(() => {
                if (!cancelled) setLoadingCommunes(false);
            });

        return () => {
            cancelled = true;
        };
    }, [provinceCode]);

    const provinceLabel =
        provinces.find((item) => String(item.code) === provinceCode)?.name || "";

    const communeLabel =
        communes.find((item) => String(item.code) === communeCode)?.name || "";

    const [
        fullName,
        setFullName,
    ] = useState("");

    const [
        email,
        setEmail,
    ] = useState("");

    const [
        ownerPhone,
        setOwnerPhone,
    ] = useState("");

    const [
        dateOfBirth,
        setDateOfBirth,
    ] = useState("");

    const [
        gender,
        setGender,
    ] = useState("");

    const [
        selectedAvatar,
        setSelectedAvatar,
    ] = useState<ImagePicker.ImagePickerAsset | null>(
        null,
    );

    const [
        selectedCover,
        setSelectedCover,
    ] = useState<ImagePicker.ImagePickerAsset | null>(
        null,
    );

    const [
        currentAvatarUrl,
        setCurrentAvatarUrl,
    ] = useState("");

    const [
        currentCoverUrl,
        setCurrentCoverUrl,
    ] = useState("");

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
                        "Lỗi",
                        "Không tìm thấy tài khoản Provider.",
                    );

                    return;
                }

                const data =
                    await getProviderProfile(
                        user.authId,
                    );

                console.log(
                    "EDIT PROVIDER PROFILE:",
                    data,
                );

                setShopName(
                    data.shopName ?? "",
                );

                setShopPhone(
                    data.shopPhone ?? "",
                );

                setDescription(
                    data.description ?? "",
                );

                setAddressDetail(
                    data.addressDetail ?? "",
                );

                setProvinceCode(
                    data.provinceCode ?? "",
                );

                setCommuneCode(
                    data.communeCode ?? "",
                );

                setFullName(
                    data.ownerFullName ?? "",
                );

                setEmail(
                    data.ownerEmail ?? "",
                );

                setOwnerPhone(
                    data.ownerPhone ?? "",
                );

                setDateOfBirth(
                    data.ownerDateOfBirth ?? "",
                );

                setGender(
                    data.ownerGender ?? "",
                );

                setCurrentAvatarUrl(
                    data.avatarUrl ?? "",
                );

                setCurrentCoverUrl(
                    data.coverUrl ?? "",
                );
            } catch (error) {
                console.error(
                    "LOAD PROFILE FORM ERROR:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    "Không thể tải thông tin hồ sơ.",
                );
            } finally {
                setLoading(false);
            }
        }, [user?.authId]);

    useEffect(() => {
        void loadProfile();
    }, [loadProfile]);

    const pickAvatar = async () => {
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
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

        if (!result.canceled) {
            setSelectedAvatar(
                result.assets[0],
            );
        }
    };

    const pickCover = async () => {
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
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [16, 7],
                quality: 0.8,
            });

        if (!result.canceled) {
            setSelectedCover(
                result.assets[0],
            );
        }
    };

    const handleSave =
        async () => {
            if (!shopName.trim()) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập tên cửa hàng.",
                );

                return;
            }

            if (!user?.authId) {
                return;
            }

            const payload = {
                shopName:
                    shopName.trim(),

                shopPhone:
                    shopPhone.trim(),

                description:
                    description.trim(),

                addressDetail:
                    addressDetail.trim(),

                provinceCode:
                    provinceCode.trim(),

                communeCode:
                    communeCode.trim(),
            };

            console.log(
                "UPDATE PROVIDER PROFILE PAYLOAD:",
                payload,
            );

            try {
                setSaving(true);

                await Promise.all([
                    updateProviderProfile(
                        user.authId,
                        payload,
                    ),

                    updateOwnerInfo(
                        user.authId,
                        {
                            fullName:
                                fullName.trim(),

                            email:
                                email.trim(),

                            phone:
                                ownerPhone.trim(),

                            dateOfBirth:
                                dateOfBirth || undefined,

                            gender:
                                gender || undefined,
                        },
                    ),
                ]);

                if (selectedAvatar) {
                    await uploadProviderAvatar(
                        user.authId,
                        {
                            uri: selectedAvatar.uri,
                            name:
                                selectedAvatar.fileName ??
                                "provider-avatar.jpg",
                            type:
                                selectedAvatar.mimeType ??
                                "image/jpeg",
                        },
                    );
                }

                if (selectedCover) {
                    await uploadProviderCover(
                        user.authId,
                        {
                            uri: selectedCover.uri,
                            name:
                                selectedCover.fileName ??
                                "provider-cover.jpg",
                            type:
                                selectedCover.mimeType ??
                                "image/jpeg",
                        },
                    );
                }

                Alert.alert(
                    "Thành công",
                    "Đã cập nhật hồ sơ nhà cung cấp.",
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
                    "UPDATE PROVIDER PROFILE ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể cập nhật",
                    error?.response?.data
                        ?.message ??
                        error?.message ??
                        "Có lỗi xảy ra khi cập nhật hồ sơ.",
                );
            } finally {
                setSaving(false);
            }
        };

    if (loading) {
        return (
            <ProviderLayout>
                <Header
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
                        Đang tải hồ sơ...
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
                    Platform.OS === "ios"
                        ? "padding"
                        : undefined
                }
            >
                <Header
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
                        paddingBottom: 40,
                    }}
                >

                    <View className="px-5 pt-5">
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            {/* COVER */}
                            <Pressable
                                onPress={() =>
                                    void pickCover()
                                }
                                className="relative"
                            >
                                {selectedCover?.uri ||
                                currentCoverUrl ? (
                                    <Image
                                        source={{
                                            uri:
                                                selectedCover?.uri ??
                                                resolveImageUrl(
                                                    currentCoverUrl,
                                                ),
                                        }}
                                        className="h-[145px] w-full bg-slate-100"
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View className="h-[145px] items-center justify-center bg-[#CBD9E6]">
                                        <Text className="text-[11px] font-semibold text-primary">
                                            Chọn ảnh bìa
                                        </Text>
                                    </View>
                                )}

                                <View className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-3 py-2">
                                    <Text className="text-[9px] font-bold text-white">
                                        Đổi ảnh bìa
                                    </Text>
                                </View>
                            </Pressable>

                            {/* AVATAR */}
                            <View className="px-4 pb-4">
                                <View className="-mt-9 flex-row items-end">
                                    <Pressable
                                        onPress={() =>
                                            void pickAvatar()
                                        }
                                    >
                                        {selectedAvatar?.uri ||
                                        currentAvatarUrl ? (
                                            <Image
                                                source={{
                                                    uri:
                                                        selectedAvatar?.uri ??
                                                        resolveImageUrl(
                                                            currentAvatarUrl,
                                                        ),
                                                }}
                                                className="h-[78px] w-[78px] rounded-2xl border-4 border-white bg-slate-100"
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <View className="h-[78px] w-[78px] items-center justify-center rounded-2xl border-4 border-white bg-[#CBD9E6]">
                                                <Text className="text-[9px] font-bold text-primary">
                                                    Ảnh
                                                </Text>
                                            </View>
                                        )}
                                    </Pressable>

                                    <View className="ml-3 flex-1 pb-1">
                                        <Text className="text-[12px] font-bold text-text">
                                            Ảnh hồ sơ
                                        </Text>

                                        <Pressable
                                            onPress={() =>
                                                void pickAvatar()
                                            }
                                        >
                                            <Text className="mt-1 text-[10px] font-semibold text-[#587C8D]">
                                                Đổi ảnh đại diện
                                            </Text>
                                        </Pressable>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </View>

                    <View className="px-5 pt-5">
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <View className="mb-4 flex-row items-center">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                    <Store
                                        size={18}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[13px] font-bold text-text">
                                        Thông tin cửa hàng
                                    </Text>

                                    <Text className="mt-0.5 text-[9px] text-text-secondary">
                                        Cập nhật thông tin hiển thị của nhà cung cấp
                                    </Text>
                                </View>
                            </View>

                            <FormInput
                                label="Tên cửa hàng"
                                required
                                value={shopName}
                                onChangeText={
                                    setShopName
                                }
                                placeholder="Nhập tên cửa hàng..."
                            />

                            <FormInput
                                label="Số điện thoại"
                                value={shopPhone}
                                onChangeText={
                                    setShopPhone
                                }
                                placeholder="Nhập số điện thoại..."
                                keyboardType="phone-pad"
                            />

                            <FormInput
                                label="Địa chỉ chi tiết"
                                value={addressDetail}
                                onChangeText={
                                    setAddressDetail
                                }
                                placeholder="Số nhà, tên đường, khu vực..."
                            />

                             {/* TỈNH / THÀNH PHỐ */}
                            <View className="mb-4">
                                <Text className="mb-1.5 text-[10px] font-bold text-text">
                                    Tỉnh / thành phố
                                </Text>

                                <Pressable
                                    onPress={() => setAreaPicker("province")}
                                    className="flex-row items-center rounded-xl border border-border bg-[#F8FAFC] px-3 py-3"
                                >
                                    <Text
                                        className="flex-1 text-[12px]"
                                        style={{ color: provinceLabel ? "#2F416D" : "#94A3B8" }}
                                    >
                                        {provinceLabel || "Chọn tỉnh / thành phố"}
                                    </Text>

                                    <ChevronDown size={16} color="#8196A0" />
                                </Pressable>
                            </View>

                            {/* XÃ / PHƯỜNG */}
                            <View className="mb-4">
                                <Text className="mb-1.5 text-[10px] font-bold text-text">
                                    Xã / phường
                                </Text>

                                <Pressable
                                    onPress={() => setAreaPicker("commune")}
                                    disabled={!provinceCode}
                                    className="flex-row items-center rounded-xl border border-border bg-[#F8FAFC] px-3 py-3"
                                    style={{ opacity: provinceCode ? 1 : 0.5 }}
                                >
                                    <Text
                                        className="flex-1 text-[12px]"
                                        style={{ color: communeLabel ? "#2F416D" : "#94A3B8" }}
                                    >
                                        {communeLabel ||
                                            (provinceCode
                                                ? "Chọn xã / phường"
                                                : "Vui lòng chọn tỉnh trước")}
                                    </Text>

                                    <ChevronDown size={16} color="#8196A0" />
                                </Pressable>
                            </View>

                            <AreaSelectModal
                                visible={areaPicker === "province"}
                                title="Chọn tỉnh / thành phố"
                                options={provinces}
                                selectedCodes={provinceCode ? [provinceCode] : []}
                                onSelect={(code) => {
                                    if (code !== provinceCode) {
                                        setProvinceCode(code);
                                        setCommuneCode("");
                                    }

                                    setAreaPicker(null);
                                }}
                                onClose={() => setAreaPicker(null)}
                            />

                            <AreaSelectModal
                                visible={areaPicker === "commune"}
                                title={`Chọn xã / phường · ${provinceLabel}`}
                                options={communes}
                                loading={loadingCommunes}
                                selectedCodes={communeCode ? [communeCode] : []}
                                onSelect={(code) => {
                                    setCommuneCode(code);
                                    setAreaPicker(null);
                                }}
                                onClose={() => setAreaPicker(null)}
                            />

                            <FormInput
                                label="Mô tả cửa hàng"
                                value={description}
                                onChangeText={
                                    setDescription
                                }
                                placeholder="Giới thiệu về cửa hàng..."
                                multiline
                                minHeight={110}
                                noMargin
                            />
                        </View>
                    </View>

                    {/* THÔNG TIN CHỦ SỞ HỮU */}
                    <View className="mt-5 px-5">
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <View className="mb-4">
                                <Text className="text-[13px] font-bold text-text">
                                    Thông tin chủ sở hữu
                                </Text>

                                <Text className="mt-0.5 text-[9px] text-text-secondary">
                                    Cập nhật thông tin cá nhân của chủ sở hữu
                                </Text>
                            </View>

                            <FormInput
                                label="Họ tên"
                                value={fullName}
                                onChangeText={
                                    setFullName
                                }
                                placeholder="Nhập họ tên..."
                            />

                            <FormInput
                                label="Email"
                                value={email}
                                onChangeText={
                                    setEmail
                                }
                                placeholder="Nhập email..."
                            />

                            <FormInput
                                label="Số điện thoại"
                                value={ownerPhone}
                                onChangeText={
                                    setOwnerPhone
                                }
                                placeholder="Nhập số điện thoại..."
                                keyboardType="phone-pad"
                            />

                            <FormInput
                                label="Ngày sinh"
                                value={dateOfBirth}
                                onChangeText={
                                    setDateOfBirth
                                }
                                placeholder="YYYY-MM-DD"
                            />

                            <FormInput
                                label="Giới tính"
                                value={gender}
                                onChangeText={
                                    setGender
                                }
                                placeholder="Nam / Nữ / Khác"
                                noMargin
                            />
                        </View>
                    </View>

                    {/* NÚT HỦY / LƯU */}
                    <View className="mt-5 px-5">
                        <View className="flex-row gap-3">
                            <Pressable
                                disabled={
                                    saving
                                }
                                onPress={() =>
                                    navigation.goBack()
                                }
                                className="h-11 flex-1 items-center justify-center rounded-xl border border-border bg-white"
                            >
                                <Text className="text-[11px] font-semibold text-text-secondary">
                                    Hủy
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={
                                    saving
                                }
                                onPress={() =>
                                    void handleSave()
                                }
                                className={`h-11 flex-[1.4] flex-row items-center justify-center rounded-xl ${
                                    saving
                                        ? "bg-slate-400"
                                        : "bg-primary"
                                }`}
                            >
                                {saving ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <>
                                        <Save
                                            size={15}
                                            color="#FFFFFF"
                                        />

                                        <Text className="ml-2 text-[11px] font-bold text-white">
                                            Lưu thay đổi
                                        </Text>
                                    </>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </ProviderLayout>
    );
}

function Header({
    onBack,
}: {
    onBack: () => void;
}) {
    return (
        <View className="flex-row items-center bg-primary px-4 py-3">
            <Pressable
                onPress={onBack}
                className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
            >
                <ArrowLeft
                    size={21}
                    color="#FFFFFF"
                />
            </Pressable>

            <View className="ml-3 flex-1">
                <Text className="text-[10px] font-semibold text-[#CBD9E6]">
                    Hồ sơ
                </Text>

                <Text className="mt-0.5 text-[17px] font-black text-white">
                    Chỉnh sửa hồ sơ
                </Text>
            </View>
        </View>
    );
}

function FormInput({
    label,
    value,
    placeholder,
    onChangeText,
    required = false,
    multiline = false,
    minHeight = 44,
    noMargin = false,
    keyboardType = "default",
}: {
    label: string;
    value: string;
    placeholder: string;
    onChangeText: (
        value: string,
    ) => void;

    required?: boolean;
    multiline?: boolean;
    minHeight?: number;
    noMargin?: boolean;

    keyboardType?:
        | "default"
        | "phone-pad"
        | "numeric";
}) {
    return (
        <View
            className={
                noMargin
                    ? ""
                    : "mb-4"
            }
        >
            <Text className="mb-1.5 text-[10px] font-bold text-text">
                {label}

                {required && (
                    <Text className="text-red-500">
                        {" "}*
                    </Text>
                )}
            </Text>

            <TextInput
                value={value}
                onChangeText={
                    onChangeText
                }
                placeholder={
                    placeholder
                }
                placeholderTextColor="#94A3B8"
                keyboardType={
                    keyboardType
                }
                multiline={
                    multiline
                }
                textAlignVertical={
                    multiline
                        ? "top"
                        : "center"
                }
                style={{
                    minHeight,
                }}
                className="rounded-xl border border-border bg-[#F8FAFC] px-3 py-3 text-[12px] text-text"
            />
        </View>
    );
}