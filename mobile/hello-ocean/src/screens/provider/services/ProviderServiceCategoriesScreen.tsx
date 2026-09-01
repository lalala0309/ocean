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

                <View className="ml-3 flex-1">
                    <Text className="text-[10px] font-semibold text-[#CBD9E6]">
                        Dịch vụ
                    </Text>

                    <Text className="mt-0.5 text-[17px] font-black text-white">
                        Loại dịch vụ
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingBottom: 36,
                }}
            >
                {/* FORM */}
                <View className="px-5 pt-5">
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="mb-4 flex-row items-center">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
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

                            <View className="ml-3">
                                <Text className="text-[13px] font-bold text-text">
                                    {editingId
                                        ? "Cập nhật loại dịch vụ"
                                        : "Thêm loại dịch vụ mới"}
                                </Text>

                                <Text className="mt-0.5 text-[9px] text-text-secondary">
                                    Tạo nhóm dịch vụ riêng cho cửa hàng
                                </Text>
                            </View>
                        </View>

                        <Text className="mb-1.5 text-[11px] font-bold text-text">
                            Tên loại dịch vụ *
                        </Text>

                        <TextInput
                            value={name}
                            onChangeText={
                                setName
                            }
                            placeholder="Ví dụ: Làm sạch"
                            placeholderTextColor="#94A3B8"
                            className="h-11 rounded-xl border border-border bg-[#F8FAFC] px-3.5 text-[12px] text-text"
                        />

                        <Text className="mb-1.5 mt-4 text-[11px] font-bold text-text">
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
                            placeholderTextColor="#94A3B8"
                            multiline
                            textAlignVertical="top"
                            className="min-h-[90px] rounded-xl border border-border bg-[#F8FAFC] px-3.5 py-3 text-[12px] leading-5 text-text"
                        />

                        <View className="mt-4 flex-row gap-3 border-t border-border pt-4">
                            <Pressable
                                onPress={
                                    resetForm
                                }
                                className="h-10 flex-1 items-center justify-center rounded-xl border border-border bg-white"
                            >
                                <Text className="text-[11px] font-semibold text-[#587C8D]">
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
                                        : "bg-primary"
                                }`}
                            >
                                {saving ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Text className="text-[11px] font-bold text-white">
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
                <View className="mt-6 px-5">
                    <View className="mb-3 flex-row items-center justify-between">
                        <Text className="text-[15px] font-bold text-text">
                            Loại dịch vụ của bạn
                        </Text>

                        <Text className="text-[10px] font-semibold text-text-secondary">
                            {categories.length} loại
                        </Text>
                    </View>

                    {loading ? (
                        <View className="items-center py-10">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />
                        </View>
                    ) : categories.length ===
                      0 ? (
                        <View className="items-center rounded-2xl border border-border bg-white py-8">
                            <FolderCog
                                size={30}
                                color="#94A3B8"
                            />

                            <Text className="mt-2 text-[11px] font-semibold text-text">
                                Chưa có loại dịch vụ
                            </Text>
                        </View>
                    ) : (
                        <View className="gap-3">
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
        <View className="rounded-2xl border border-border bg-white p-4">
            <View className="flex-row items-start">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                    <FolderCog
                        size={18}
                        color="#2F416D"
                    />
                </View>

                <View className="ml-3 flex-1">
                    <Text className="text-[12px] font-bold text-text">
                        {category.name}
                    </Text>

                    <Text
                        numberOfLines={2}
                        className="mt-1 text-[10px] leading-4 text-text-secondary"
                    >
                        {category.description?.trim()
                            ? category.description
                            : "Chưa có mô tả."}
                    </Text>
                </View>

                <View className="ml-2 flex-row gap-1.5">
                    <Pressable
                        onPress={onEdit}
                        hitSlop={8}
                        className="h-7 w-7 items-center justify-center rounded-lg border border-border bg-[#F8FAFC]"
                    >
                        <Edit3
                            size={12}
                            color="#2F416D"
                        />
                    </Pressable>

                    <Pressable
                        onPress={onDelete}
                        hitSlop={8}
                        className="h-7 w-7 items-center justify-center rounded-lg border border-red-100 bg-red-50"
                    >
                        <Trash2
                            size={12}
                            color="#EF4444"
                        />
                    </Pressable>
                </View>
            </View>
        </View>
    );
}