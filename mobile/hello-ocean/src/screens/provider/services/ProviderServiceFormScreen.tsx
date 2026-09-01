import {
    ArrowLeft,
    Camera,
    Check,
    ChevronDown,
    ImagePlus,
    Plus,
    Save,
    X,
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
    createService,
    getServiceById,
    updateService,
    getCategoriesByProvider,
    uploadServiceThumbnail,
    uploadServiceImages,
} from "../../../api/ServiceApi";

import {
    getProviderProfile,
} from "../../../api/ProviderApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServiceForm"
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

export default function ProviderServiceFormScreen({
    navigation,
    route,
}: Props) {
    const serviceId =
        route.params?.serviceId;

    const isEditing =
        serviceId !== undefined;

    const {
        user,
    } = useAuth();

    const [
        categories,
        setCategories,
    ] = useState<any[]>([]);

    const [
        categoryId,
        setCategoryId,
    ] = useState<number | null>(
        null,
    );

    const [
        showCategoryPicker,
        setShowCategoryPicker,
    ] = useState(false);

    const [
        name,
        setName,
    ] = useState("");

    const [
        shortDescription,
        setShortDescription,
    ] = useState("");

    const [
        description,
        setDescription,
    ] = useState("");

    const [
        steps,
        setSteps,
    ] = useState("");

    const [
        notes,
        setNotes,
    ] = useState("");

    const [
        policy,
        setPolicy,
    ] = useState("");

    const [
        condition,
        setCondition,
    ] = useState("");

    const [
        isActive,
        setIsActive,
    ] = useState(true);

    const [
        thumbnail,
        setThumbnail,
    ] = useState<string | null>(
        null,
    );

    const [
        selectedThumbnail,
        setSelectedThumbnail,
    ] =
        useState<ImagePicker.ImagePickerAsset | null>(
            null,
        );

    const [
        selectedImages,
        setSelectedImages,
    ] =
        useState<ImagePicker.ImagePickerAsset[]>(
            [],
        );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        saving,
        setSaving,
    ] = useState(false);

    const selectedCategory =
        categories.find(
            (item) =>
                item.categoryId ===
                categoryId,
        );

    const loadData =
        useCallback(async () => {
            try {
                setLoading(true);

                if (!user?.authId) {
                    console.log(
                        "Không tìm thấy authId",
                    );
                    return;
                }

                // 1. Lấy profile provider
                const provider =
                    await getProviderProfile(
                        user.authId,
                    );

                console.log(
                    "FORM PROVIDER PROFILE:",
                    provider,
                );

                // 2. Lấy category của provider
                const categoryData =
                    await getCategoriesByProvider(
                        provider.profileId,
                    );

                console.log(
                    "FORM CATEGORIES:",
                    categoryData,
                );

                const nextCategories =
                    Array.isArray(categoryData)
                        ? categoryData
                        : [];

                setCategories(
                    nextCategories,
                );

                // 3. Nếu đang chỉnh sửa thì lấy service thật
                if (
                    isEditing &&
                    serviceId
                ) {
                    const serviceData =
                        await getServiceById(
                            serviceId,
                        );

                    console.log(
                        "EDIT SERVICE DATA:",
                        serviceData,
                    );

                    setCategoryId(
                        serviceData.categoryId ??
                            null,
                    );

                    setName(
                        serviceData.name ?? "",
                    );

                    setShortDescription(
                        serviceData.shortDescription ??
                            "",
                    );

                    setDescription(
                        serviceData.description ??
                            "",
                    );

                    setSteps(
                        serviceData.steps ?? "",
                    );

                    setNotes(
                        serviceData.notes ?? "",
                    );

                    setPolicy(
                        serviceData.policy ?? "",
                    );

                    setCondition(
                        serviceData.condition ??
                            "",
                    );

                    setIsActive(
                        serviceData.isActive ??
                            true,
                    );

                    setThumbnail(
                        serviceData.imageUrl ??
                            null,
                    );
                } else if (
                    nextCategories.length > 0
                ) {
                    // Khi thêm mới thì mặc định chọn category đầu tiên
                    setCategoryId(
                        nextCategories[0]
                            .categoryId,
                    );
                }
            } catch (error) {
                console.error(
                    "LOAD SERVICE FORM ERROR:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    "Không thể tải thông tin dịch vụ.",
                );
            } finally {
                setLoading(false);
            }
        }, [
            user?.authId,
            isEditing,
            serviceId,
        ]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    if (loading) {
        return (
            <ProviderLayout>
                <View className="flex-row items-center bg-primary px-4 py-3">
                    <Pressable
                        onPress={() =>
                            navigation.goBack()
                        }
                        className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
                    >
                        <ArrowLeft
                            size={21}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-black text-white">
                        {isEditing
                            ? "Chỉnh sửa dịch vụ"
                            : "Thêm dịch vụ"}
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[11px] text-text-secondary">
                        Đang tải thông tin dịch vụ...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    const pickThumbnail = async () => {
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
                aspect: [16, 9],
                quality: 0.8,
            });

        if (!result.canceled) {
            setSelectedThumbnail(
                result.assets[0],
            );
        }
    };

    const pickServiceImages = async () => {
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
                allowsMultipleSelection: true,
                quality: 0.8,
            });

        if (!result.canceled) {
            setSelectedImages(
                result.assets,
            );
        }
    };

    const handleSave = async () => {
        if (!categoryId) {
            Alert.alert(
                "Thiếu thông tin",
                "Vui lòng chọn loại dịch vụ.",
            );
            return;
        }

        if (!name.trim()) {
            Alert.alert(
                "Thiếu thông tin",
                "Vui lòng nhập tên dịch vụ.",
            );
            return;
        }

        if (!user?.authId) {
            Alert.alert(
                "Lỗi",
                "Không tìm thấy thông tin tài khoản Provider.",
            );
            return;
        }

        const payload = {
            categoryId,
            name: name.trim(),
            shortDescription:
                shortDescription.trim(),
            description:
                description.trim(),
            steps:
                steps.trim(),
            notes:
                notes.trim(),
            policy:
                policy.trim(),
            condition:
                condition.trim(),
            isActive,
        };

        console.log(
            isEditing
                ? "UPDATE SERVICE PAYLOAD:"
                : "CREATE SERVICE PAYLOAD:",
            payload,
        );

        try {
            setSaving(true);

            let targetServiceId:
                number;

            /*
            * 1. TẠO / CẬP NHẬT SERVICE
            */
            if (
                isEditing &&
                serviceId
            ) {
                await updateService(
                    serviceId,
                    payload,
                );

                targetServiceId =
                    serviceId;
            } else {
                const createdService =
                    await createService(
                        payload,
                    );

                console.log(
                    "CREATED SERVICE:",
                    createdService,
                );

                targetServiceId =
                    createdService.serviceId;
            }

            /*
            * 2. UPLOAD ẢNH ĐẠI DIỆN
            */
            if (selectedThumbnail) {
                await uploadServiceThumbnail(
                    targetServiceId,
                    user.authId,
                    {
                        uri:
                            selectedThumbnail.uri,

                        name:
                            selectedThumbnail.fileName ??
                            "service-thumbnail.jpg",

                        type:
                            selectedThumbnail.mimeType ??
                            "image/jpeg",
                    },
                );
            }

            /*
            * 3. UPLOAD ẢNH CHI TIẾT
            */
            if (
                selectedImages.length >
                0
            ) {
                const files =
                    selectedImages.map(
                        (
                            image,
                            index,
                        ) => ({
                            uri:
                                image.uri,

                            name:
                                image.fileName ??
                                `service-image-${index + 1}.jpg`,

                            type:
                                image.mimeType ??
                                "image/jpeg",
                        }),
                    );

                await uploadServiceImages(
                    targetServiceId,
                    user.authId,
                    files,
                );
            }

            Alert.alert(
                "Thành công",
                isEditing
                    ? "Đã cập nhật dịch vụ."
                    : "Đã tạo dịch vụ mới.",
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
                "SAVE SERVICE ERROR:",
                error,
            );

            Alert.alert(
                "Không thể lưu",
                error?.response?.data
                    ?.message ??
                    error?.message ??
                    "Có lỗi xảy ra khi lưu dịch vụ.",
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-primary px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                        active:bg-white/20
                    "
                >
                    <ArrowLeft
                        size={21}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                        Quản lý dịch vụ
                    </Text>

                    <Text className="mt-0.5 text-[17px] font-black text-white">
                        {isEditing
                            ? "Chỉnh sửa dịch vụ"
                            : "Thêm dịch vụ"}
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    paddingBottom: 120,
                }}
            >
                {/* IMAGE */}
                <Section title="Hình ảnh">
                    <Text className="mb-2 text-[11px] font-bold text-text">
                        Ảnh đại diện
                    </Text>

                    {selectedThumbnail?.uri || thumbnail ? (
                        <View className="overflow-hidden rounded-2xl border border-border">
                            <Image
                                source={{
                                    uri:
                                        selectedThumbnail?.uri ??
                                        resolveImageUrl(
                                            thumbnail,
                                        ),
                                }}
                                className="h-[180px] w-full bg-slate-100"
                                resizeMode="cover"
                            />

                            <Pressable
                                onPress={() =>
                                    void pickThumbnail()
                                }
                                className="
                                    absolute
                                    bottom-3
                                    right-3
                                    flex-row
                                    items-center
                                    rounded-xl
                                    bg-black/60
                                    px-3
                                    py-2
                                "
                            >
                                <Camera
                                    size={14}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-1.5 text-[10px] font-bold text-white">
                                    Đổi ảnh
                                </Text>
                            </Pressable>
                        </View>
                    ) : (
                        <Pressable
                            onPress={() =>
                                void pickThumbnail()
                            }
                            className="
                                h-[150px]
                                items-center
                                justify-center
                                rounded-2xl
                                border-2
                                border-dashed
                                border-border
                                bg-[#FAFAFA]
                            "
                        >
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <Camera
                                    size={20}
                                    color="#2F416D"
                                />
                            </View>

                            <Text className="mt-2 text-[11px] font-bold text-primary">
                                Thêm ảnh đại diện
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                PNG, JPG hoặc WEBP
                            </Text>
                        </Pressable>
                    )}

                    <View className="my-4 h-px bg-border" />

                    <View className="flex-row items-center justify-between">
                        <View>
                            <Text className="text-[11px] font-bold text-text">
                                Ảnh chi tiết
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                Có thể thêm nhiều hình ảnh mô tả dịch vụ
                            </Text>
                        </View>

                        <Pressable
                            onPress={() =>
                                void pickServiceImages()
                            }
                            className="flex-row items-center rounded-xl bg-[#EEF2F7] px-3 py-2"
                        >
                            <ImagePlus
                                size={14}
                                color="#2F416D"
                            />

                            <Text className="ml-1.5 text-[10px] font-bold text-primary">
                                Thêm ảnh
                            </Text>
                        </Pressable>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-2">
                        {selectedImages.map(
                            (
                                image,
                                index,
                            ) => (
                                <View
                                    key={`${image.uri}-${index}`}
                                    className="relative h-[72px] w-[72px] overflow-hidden rounded-xl bg-[#EEF2F7]"
                                >
                                    <Image
                                        source={{
                                            uri: image.uri,
                                        }}
                                        className="h-full w-full"
                                        resizeMode="cover"
                                    />

                                    <Pressable
                                        onPress={() =>
                                            setSelectedImages(
                                                (
                                                    current,
                                                ) =>
                                                    current.filter(
                                                        (
                                                            _,
                                                            imageIndex,
                                                        ) =>
                                                            imageIndex !==
                                                            index,
                                                    ),
                                            )
                                        }
                                        className="absolute right-1 top-1 h-5 w-5 items-center justify-center rounded-full bg-black/50"
                                    >
                                        <X
                                            size={10}
                                            color="#FFFFFF"
                                        />
                                    </Pressable>
                                </View>
                            ),
                        )}

                        <Pressable
                            onPress={() =>
                                void pickServiceImages()
                            }
                            className="h-[72px] w-[72px] items-center justify-center rounded-xl border border-dashed border-border bg-[#FAFAFA]"
                        >
                            <Plus
                                size={18}
                                color="#94A3B8"
                            />
                        </Pressable>
                    </View>
                </Section>

                {/* BASIC INFO */}
                <Section title="Thông tin cơ bản">
                    <FieldLabel
                        label="Loại dịch vụ"
                        required
                    />

                    <Pressable
                        onPress={() =>
                            setShowCategoryPicker(
                                (value) =>
                                    !value,
                            )
                        }
                        className="
                            mb-4
                            flex-row
                            items-center
                            justify-between
                            rounded-xl
                            border
                            border-border
                            bg-white
                            px-3
                            py-3
                        "
                    >
                        <Text className="text-[12px] font-semibold text-text">
                            {
                                selectedCategory?.name
                            }
                        </Text>

                        <ChevronDown
                            size={17}
                            color="#64748B"
                        />
                    </Pressable>

                    {showCategoryPicker && (
                        <View className="mb-4 overflow-hidden rounded-xl border border-border bg-white">
                            {categories.map(
                                (
                                    category,
                                    index,
                                ) => (
                                    <Pressable
                                        key={
                                            category.categoryId
                                        }
                                        onPress={() => {
                                            setCategoryId(
                                                category.categoryId,
                                            );

                                            setShowCategoryPicker(
                                                false,
                                            );
                                        }}
                                        className={`
                                            flex-row
                                            items-center
                                            justify-between
                                            px-3
                                            py-3
                                            ${
                                                index !==
                                                categories.length - 1
                                                    ? "border-b border-border"
                                                    : ""
                                            }
                                        `}
                                    >
                                        <Text className="text-[12px] text-text">
                                            {category.name}
                                        </Text>

                                        {category.categoryId ===
                                            categoryId && (
                                            <Check
                                                size={16}
                                                color="#2F416D"
                                            />
                                        )}
                                    </Pressable>
                                ),
                            )}
                        </View>
                    )}

                    <FormInput
                        label="Tên dịch vụ"
                        required
                        placeholder="Nhập tên dịch vụ..."
                        value={name}
                        onChangeText={
                            setName
                        }
                    />

                    <FormInput
                        label="Mô tả ngắn"
                        placeholder="Giới thiệu ngắn về dịch vụ..."
                        value={
                            shortDescription
                        }
                        onChangeText={
                            setShortDescription
                        }
                        multiline
                        minHeight={75}
                    />
                </Section>

                {/* DETAILS */}
                <Section title="Nội dung chi tiết">
                    <FormInput
                        label="Mô tả chi tiết"
                        placeholder="Nhập nội dung mô tả..."
                        value={
                            description
                        }
                        onChangeText={
                            setDescription
                        }
                        multiline
                        minHeight={110}
                    />

                    <FormInput
                        label="Quy trình thực hiện"
                        placeholder="Bước 1...&#10;Bước 2..."
                        value={
                            steps
                        }
                        onChangeText={
                            setSteps
                        }
                        multiline
                        minHeight={110}
                    />

                    <FormInput
                        label="Lưu ý sau sử dụng"
                        placeholder="Nhập các lưu ý cần thiết..."
                        value={
                            notes
                        }
                        onChangeText={
                            setNotes
                        }
                        multiline
                        minHeight={90}
                    />

                    <FormInput
                        label="Chính sách bảo hành"
                        placeholder="Nhập chính sách bảo hành..."
                        value={
                            policy
                        }
                        onChangeText={
                            setPolicy
                        }
                        multiline
                        minHeight={90}
                    />

                    <FormInput
                        label="Điều kiện áp dụng"
                        placeholder="Nhập điều kiện áp dụng..."
                        value={
                            condition
                        }
                        onChangeText={
                            setCondition
                        }
                        multiline
                        minHeight={90}
                        noMargin
                    />
                </Section>

                {/* STATUS */}
                <Section title="Trạng thái">
                    <View className="flex-row gap-3">
                        <StatusOption
                            title="Hoạt động"
                            description="Khách hàng có thể đặt dịch vụ"
                            selected={
                                isActive
                            }
                            onPress={() =>
                                setIsActive(
                                    true,
                                )
                            }
                        />

                        <StatusOption
                            title="Tạm dừng"
                            description="Tạm ẩn khỏi khách hàng"
                            selected={
                                !isActive
                            }
                            onPress={() =>
                                setIsActive(
                                    false,
                                )
                            }
                        />
                    </View>
                </Section>
            </ScrollView>

            {/* SAVE */}
            <View className="absolute bottom-0 left-0 right-0 border-t border-border bg-white px-5 pb-4 pt-3">
                <View className="flex-row gap-3">
                    <Pressable
                        onPress={() =>
                            navigation.goBack()
                        }
                        className="
                            flex-1
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-border
                            bg-white
                            py-3
                        "
                    >
                        <Text className="text-[12px] font-bold text-text-secondary">
                            Hủy
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            void handleSave();
                        }}
                        disabled={saving}
                        className={`
                            flex-[1.5]
                            flex-row
                            items-center
                            justify-center
                            rounded-xl
                            bg-primary
                            py-3
                            active:opacity-80
                            ${saving ? "opacity-50" : ""}
                        `}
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
                                    {isEditing
                                        ? "Lưu thay đổi"
                                        : "Tạo dịch vụ"}
                                </Text>
                            </>
                        )}
                    </Pressable>
                </View>
            </View>
        </ProviderLayout>
    );
}

type SectionProps = {
    title: string;
    children: React.ReactNode;
};

function Section({
    title,
    children,
}: SectionProps) {
    return (
        <View className="mt-5 px-5">
            <Text className="mb-3 text-[15px] font-black text-text">
                {title}
            </Text>

            <View className="rounded-2xl border border-border bg-white p-4">
                {children}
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
        <Text className="mb-1.5 text-[10px] font-bold text-text">
            {label}

            {required && (
                <Text className="text-red-500">
                    {" "}*
                </Text>
            )}
        </Text>
    );
}

type FormInputProps = {
    label: string;
    value: string;
    placeholder: string;

    required?: boolean;

    multiline?: boolean;

    minHeight?: number;

    noMargin?: boolean;

    onChangeText:
        (
            value: string,
        ) => void;
};

function FormInput({
    label,
    value,
    placeholder,
    required = false,
    multiline = false,
    minHeight = 44,
    noMargin = false,
    onChangeText,
}: FormInputProps) {
    return (
        <View
            className={
                noMargin
                    ? ""
                    : "mb-4"
            }
        >
            <FieldLabel
                label={label}
                required={
                    required
                }
            />

            <TextInput
                value={value}
                onChangeText={
                    onChangeText
                }
                placeholder={
                    placeholder
                }
                placeholderTextColor="#94A3B8"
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
                className="
                    rounded-xl
                    border
                    border-border
                    bg-white
                    px-3
                    py-3
                    text-[12px]
                    text-text
                "
            />
        </View>
    );
}

function StatusOption({
    title,
    description,
    selected,
    onPress,
}: {
    title: string;
    description: string;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`
                flex-1
                rounded-xl
                border
                p-3
                ${
                    selected
                        ? "border-primary bg-[#EEF2F7]"
                        : "border-border bg-white"
                }
            `}
        >
            <View className="flex-row items-center justify-between">
                <Text className="text-[11px] font-bold text-text">
                    {title}
                </Text>

                {selected && (
                    <View className="h-5 w-5 items-center justify-center rounded-full bg-primary">
                        <Check
                            size={12}
                            color="#FFFFFF"
                        />
                    </View>
                )}
            </View>

            <Text className="mt-1.5 text-[9px] leading-4 text-text-secondary">
                {description}
            </Text>
        </Pressable>
    );
}

function ImagePlaceholder() {
    return (
        <View className="relative h-[72px] w-[72px] overflow-hidden rounded-xl bg-[#EEF2F7]">
            <View className="flex-1 items-center justify-center">
                <ImagePlus
                    size={18}
                    color="#94A3B8"
                />
            </View>

            <Pressable className="absolute right-1 top-1 h-5 w-5 items-center justify-center rounded-full bg-black/50">
                <X
                    size={10}
                    color="#FFFFFF"
                />
            </Pressable>
        </View>
    );
}