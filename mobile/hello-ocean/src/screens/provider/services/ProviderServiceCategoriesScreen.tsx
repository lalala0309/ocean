import {
    ArrowLeft,
    Edit3,
    FolderCog,
    Plus,
    Trash2,
} from "lucide-react-native";

import {
    useCallback,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    createProviderServiceCategory,
    deleteProviderServiceCategory,
    getCategoriesByProvider,
    updateProviderServiceCategory,
    type ProviderServiceCategory,
} from "../../../api/ServiceApi";

import {
    getProviderProfile,
} from "../../../api/ProviderApi";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    useAuth,
} from "../../../hooks/useAuth";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServiceCategories"
    >;

export default function ProviderServiceCategoriesScreen({
    navigation,
}: Props) {
    const { user } = useAuth();

    const [
        categories,
        setCategories,
    ] = useState<
        ProviderServiceCategory[]
    >([]);

    const [
        providerId,
        setProviderId,
    ] = useState<number | null>(
        null,
    );

    const [
        parentId,
        setParentId,
    ] = useState<number | null>(
        null,
    );

    const [
        editingId,
        setEditingId,
    ] = useState<number | null>(
        null,
    );

    const [
        name,
        setName,
    ] = useState("");

    const [
        description,
        setDescription,
    ] = useState("");

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        saving,
        setSaving,
    ] = useState(false);

    const loadData =
        useCallback(async () => {
            try {
                setLoading(true);

                const authId =
                    user?.authId;

                if (!authId) {
                    return;
                }

                const profile =
                    await getProviderProfile(
                        authId,
                    );

                setProviderId(
                    profile.profileId,
                );

                setParentId(
                    profile.serviceCategoryId ?? null,
                );

                const data =
                    await getCategoriesByProvider(
                        profile.profileId,
                    );

                setCategories(
                    Array.isArray(data)
                        ? data
                        : [],
                );
            } catch (error) {
                console.error(
                    "LOAD CATEGORY ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể tải dữ liệu",
                    "Không thể tải danh sách loại dịch vụ.",
                );
            } finally {
                setLoading(false);
            }
        }, [user?.authId]);

    useFocusEffect(
        useCallback(() => {
            void loadData();
        }, [loadData]),
    );

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setDescription("");
    };

    const handleEdit = (
        category: ProviderServiceCategory,
    ) => {
        setEditingId(
            category.categoryId,
        );

        setName(
            category.name ?? "",
        );

        setDescription(
            category.description ??
                "",
        );
    };

    const handleSave =
        async () => {
            const trimmedName =
                name.trim();

            if (!trimmedName) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập tên loại dịch vụ.",
                );

                return;
            }

            try {
                setSaving(true);

                if (editingId) {
                    await updateProviderServiceCategory(
                        editingId,
                        {
                            name:
                                trimmedName,
                            description:
                                description.trim(),
                        },
                    );
                } else {
                    if (
                        !providerId ||
                        !parentId
                    ) {
                        Alert.alert(
                            "Thiếu thông tin Provider",
                            "Không xác định được Provider hoặc hình thức kinh doanh.",
                        );

                        return;
                    }

                    await createProviderServiceCategory(
                        {
                            providerId,
                            parentId,
                            name:
                                trimmedName,
                            description:
                                description.trim(),
                        },
                    );
                }

                await loadData();

                resetForm();

                Alert.alert(
                    "Thành công",
                    editingId
                        ? "Đã cập nhật loại dịch vụ."
                        : "Đã thêm loại dịch vụ.",
                );
            } catch (error: any) {
                console.error(
                    "SAVE CATEGORY ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể lưu",
                    error?.response?.data
                        ?.message ??
                        "Không thể lưu loại dịch vụ.",
                );
            } finally {
                setSaving(false);
            }
        };

    const handleDelete = (
        category: ProviderServiceCategory,
    ) => {
        Alert.alert(
            "Xóa loại dịch vụ",
            `Bạn có chắc muốn xóa "${category.name}" không?`,
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xóa",
                    style: "destructive",

                    onPress: async () => {
                        try {
                            await deleteProviderServiceCategory(
                                category.categoryId,
                            );

                            if (
                                editingId ===
                                category.categoryId
                            ) {
                                resetForm();
                            }

                            await loadData();
                        } catch (
                            error: any
                        ) {
                            console.error(
                                "DELETE CATEGORY ERROR:",
                                error,
                            );

                            Alert.alert(
                                "Không thể xóa",
                                error
                                    ?.response
                                    ?.data
                                    ?.message ??
                                    "Không thể xóa loại dịch vụ.",
                            );
                        }
                    },
                },
            ],
        );
    };

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:opacity-70"
                >
                    <ArrowLeft
                        size={18}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-medium text-[#CBD9E6]">
                        Dịch vụ
                    </Text>

                    <Text className="mt-0.5 text-[19px] font-bold text-white">
                        Loại dịch vụ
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
                    paddingBottom: 36,
                }}
            >
                {/* FORM */}
                <View className="px-4 pt-3">
                    <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                        <View className="mb-3 flex-row items-center">
                            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3F8]">
                                {editingId ? (
                                    <Edit3
                                        size={18}
                                        color="#2F416D"
                                    />
                                ) : (
                                    <Plus
                                        size={18}
                                        color="#2F416D"
                                    />
                                )}
                            </View>

                            <View className="ml-2.5 flex-1">
                                <Text className="text-[13px] font-semibold text-[#2F416D]">
                                    {editingId
                                        ? "Cập nhật loại dịch vụ"
                                        : "Thêm loại dịch vụ mới"}
                                </Text>

                                <Text className="mt-0.5 text-[11px] text-[#475569]">
                                    Tạo nhóm dịch vụ riêng cho cửa hàng
                                </Text>
                            </View>
                        </View>

                        <Text className="mb-1.5 text-[12px] font-semibold text-[#2F416D]">
                            Tên loại dịch vụ *
                        </Text>

                        <TextInput
                            value={name}
                            onChangeText={
                                setName
                            }
                            placeholder="Ví dụ: Làm sạch"
                            placeholderTextColor="#64748B"
                            className="h-11 rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3 text-[12px] text-[#2F416D]"
                        />

                        <Text className="mb-1.5 mt-3 text-[12px] font-semibold text-[#2F416D]">
                            Mô tả
                        </Text>

                        <TextInput
                            value={
                                description
                            }
                            onChangeText={
                                setDescription
                            }
                            placeholder="Mô tả loại dịch vụ..."
                            placeholderTextColor="#64748B"
                            multiline
                            textAlignVertical="top"
                            className="min-h-[76px] rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3 py-3 text-[12px] leading-5 text-[#2F416D]"
                        />

                        <View className="mt-3 flex-row gap-2 border-t border-[#EDF2F5] pt-3">
                            <Pressable
                                onPress={
                                    resetForm
                                }
                                className="h-10 flex-1 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                            >
                                <Text className="text-[12px] font-medium text-[#475569]">
                                    {editingId
                                        ? "Hủy"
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
                                className={`h-10 flex-[1.25] items-center justify-center rounded-xl ${
                                    saving
                                        ? "bg-slate-400"
                                        : "bg-[#2F416D]"
                                }`}
                            >
                                {saving ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Text className="text-[12px] font-semibold text-white">
                                        {editingId
                                            ? "Cập nhật"
                                            : "Thêm loại"}
                                    </Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </View>

                {/* LIST */}
                <View className="mt-4 px-4">
                    <View className="mb-3 flex-row items-center justify-between">
                        <Text className="text-[14px] font-semibold text-[#2F416D]">
                            Loại dịch vụ của bạn
                        </Text>

                        <Text className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569]">
                            {categories.length} loại
                        </Text>
                    </View>

                    {loading ? (
                        <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white py-7">
                            <ActivityIndicator
                                size="small"
                                color="#2F416D"
                            />
                        </View>
                    ) : categories.length ===
                      0 ? (
                        <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white py-8">
                            <FolderCog
                                size={24}
                                color="#587C8D"
                            />

                            <Text className="mt-2 text-[11px] font-semibold text-[#2F416D]">
                                Chưa có loại dịch vụ
                            </Text>
                        </View>
                    ) : (
                        <View className="gap-2">
                            {categories.map(
                                (
                                    category,
                                ) => (
                                    <CategoryCard
                                        key={
                                            category.categoryId
                                        }
                                        category={
                                            category
                                        }
                                        onEdit={() =>
                                            handleEdit(
                                                category,
                                            )
                                        }
                                        onDelete={() =>
                                            handleDelete(
                                                category,
                                            )
                                        }
                                    />
                                ),
                            )}
                        </View>
                    )}
                </View>
            </ScrollView>
        </ProviderLayout>
    );
}

function CategoryCard({
    category,
    onEdit,
    onDelete,
}: {
    category: ProviderServiceCategory;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
            <View className="flex-row items-start">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3F8]">
                    <FolderCog
                        size={18}
                        color="#2F416D"
                    />
                </View>

                <View className="ml-3 flex-1">
                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                        {category.name}
                    </Text>

                    <Text
                        numberOfLines={2}
                        className="mt-1 text-[11px] leading-4 text-[#475569]"
                    >
                        {category.description?.trim()
                            ? category.description
                            : "Chưa có mô tả."}
                    </Text>
                </View>

                <View className="ml-2 flex-row gap-2">
                    <Pressable
                        onPress={onEdit}
                        accessibilityLabel={`Chỉnh sửa ${category.name}`}
                        hitSlop={4}
                        className="h-8 w-8 items-center justify-center rounded-lg border border-[#D9E6F2] bg-[#F8FAFC]"
                    >
                        <Edit3
                            size={14}
                            color="#2F416D"
                        />
                    </Pressable>

                    <Pressable
                        onPress={onDelete}
                        accessibilityLabel={`Xóa ${category.name}`}
                        hitSlop={4}
                        className="h-8 w-8 items-center justify-center rounded-lg border border-[#F0DDE0] bg-[#FFF7F8]"
                    >
                        <Trash2
                            size={14}
                            color="#B45360"
                        />
                    </Pressable>
                </View>
            </View>
        </View>
    );
}