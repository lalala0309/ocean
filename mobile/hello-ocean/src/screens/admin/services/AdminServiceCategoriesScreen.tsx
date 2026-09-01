import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    Edit2,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminServiceCategoryDeleteModal from "../../../components/admin/services/categories/AdminServiceCategoryDeleteModal";
import AdminServiceCategoryFormModal from "../../../components/admin/services/categories/AdminServiceCategoryFormModal";
import AdminServiceCategoryTable from "../../../components/admin/services/categories/AdminServiceCategoryTable";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminServiceCategory,
} from "../../../types/admin/serviceCategory";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminServiceCategories"
    >;

const initialCategories: AdminServiceCategory[] =
    [
        {
            categoryId: 1,

            name: "Vệ sinh",

            description:
                "Các dịch vụ vệ sinh nhà cửa, thiết bị và không gian sống.",

            parentId: null,

            partnerCount: 23,

            status: "ACTIVE",
        },

        {
            categoryId: 2,

            name: "Sửa chữa",

            description:
                "Sửa chữa điện, nước, điện lạnh và thiết bị gia dụng.",

            parentId: null,

            partnerCount: 15,

            status: "ACTIVE",
        },

        {
            categoryId: 3,

            name: "Làm đẹp",

            description:
                "Chăm sóc cá nhân, tóc, móng và các dịch vụ làm đẹp.",

            parentId: null,

            partnerCount: 8,

            status: "ACTIVE",
        },

        {
            categoryId: 4,

            name:
                "Chăm sóc thú cưng",

            description:
                "Tắm, cắt tỉa, chăm sóc và hỗ trợ thú cưng.",

            parentId: null,

            partnerCount: 12,

            status: "ACTIVE",
        },

        {
            categoryId: 5,

            name:
                "Gia sư và đào tạo",

            description:
                "Dạy học, hướng dẫn kỹ năng và đào tạo tại nhà.",

            parentId: null,

            partnerCount: 0,

            status: "INACTIVE",
        },
    ];

export default function AdminServiceCategoriesScreen({
    navigation,
}: Props) {
    const [
        categories,
        setCategories,
    ] =
        useState<
            AdminServiceCategory[]
        >(initialCategories);

    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        formVisible,
        setFormVisible,
    ] = useState(false);

    const [
        editingCategory,
        setEditingCategory,
    ] =
        useState<
            AdminServiceCategory | null
        >(null);

    const [
        menuCategory,
        setMenuCategory,
    ] =
        useState<
            AdminServiceCategory | null
        >(null);

    const [
        deleteCategory,
        setDeleteCategory,
    ] =
        useState<
            AdminServiceCategory | null
        >(null);

    const filteredCategories =
        useMemo(() => {
            const search =
                normalizeText(
                    keyword,
                );

            return categories.filter(
                (category) => {
                    if (
                        category.parentId !==
                        null
                    ) {
                        return false;
                    }

                    if (!search) {
                        return true;
                    }

                    return (
                        normalizeText(
                            category.name,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            category.description ??
                            "",
                        ).includes(
                            search,
                        )
                    );
                },
            );
        }, [
            categories,
            keyword,
        ]);

    const handleCreate = (
        data: {
            name: string;
            description: string;
        },
    ) => {
        const nextId =
            Math.max(
                ...categories.map(
                    (item) =>
                        item.categoryId,
                ),
                0,
            ) + 1;

        setCategories(
            (current) => [
                ...current,
                {
                    categoryId:
                        nextId,

                    name: data.name,

                    description:
                        data.description,

                    parentId: null,

                    partnerCount: 0,

                    status:
                        "ACTIVE",
                },
            ],
        );

        setFormVisible(false);
    };

    const handleUpdate = (
        data: {
            name: string;
            description: string;
        },
    ) => {
        if (
            !editingCategory
        ) {
            return;
        }

        setCategories(
            (current) =>
                current.map(
                    (item) =>
                        item.categoryId ===
                            editingCategory.categoryId
                            ? {
                                ...item,

                                name:
                                    data.name,

                                description:
                                    data.description,
                            }
                            : item,
                ),
        );

        setEditingCategory(null);
        setFormVisible(false);
    };

    const handleDelete = () => {
        if (!deleteCategory) {
            return;
        }

        if (
            deleteCategory.partnerCount >
            0
        ) {
            return;
        }

        setCategories(
            (current) =>
                current.filter(
                    (item) =>
                        item.categoryId !==
                        deleteCategory.categoryId,
                ),
        );

        setDeleteCategory(null);
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Danh mục dịch vụ"
                subtitle={`${categories.length} loại dịch vụ`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-3 pb-10 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                {/* Header */}
                <View className="mb-3 flex-row items-center gap-2">
                    <View className="flex-1">
                        <Text className="text-base font-semibold text-text">
                            Loại dịch vụ
                        </Text>

                        <Text className="mt-0.5 text-xs text-text-secondary">
                            Quản lý các hình thức kinh doanh trên Ocean
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => {
                            setEditingCategory(
                                null,
                            );

                            setFormVisible(
                                true,
                            );
                        }}
                        className="flex-row items-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 active:opacity-85"
                    >
                        <Plus
                            size={16}
                            color="#FFFFFF"
                        />

                        <Text className="text-xs font-semibold text-white">
                            Thêm mới
                        </Text>
                    </Pressable>
                </View>

                {/* Search */}
                <View className="mb-3 flex-row items-center gap-2 rounded-xl border border-border bg-white px-3">
                    <Search
                        size={17}
                        color="#64748B"
                    />

                    <TextInput
                        value={keyword}
                        onChangeText={
                            setKeyword
                        }
                        placeholder="Tìm loại dịch vụ..."
                        placeholderTextColor="#94A3B8"
                        className="flex-1 py-3 text-sm text-text"
                    />

                    {!!keyword && (
                        <Pressable
                            onPress={() => {
                                setKeyword("");
                            }}
                        >
                            <X
                                size={16}
                                color="#94A3B8"
                            />
                        </Pressable>
                    )}
                </View>

                <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-xs text-text-secondary">
                        {
                            filteredCategories.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                <AdminServiceCategoryTable
                    categories={
                        filteredCategories
                    }
                    onPressCategory={(
                        category,
                    ) => {
                        navigation.navigate(
                            "AdminServiceCategoryProviders",
                            {
                                categoryId:
                                    category.categoryId,

                                categoryName:
                                    category.name,
                            },
                        );
                    }}
                    onPressMenu={(
                        category,
                    ) => {
                        setMenuCategory(
                            category,
                        );
                    }}
                />
            </ScrollView>

            {/* Menu sửa / xóa */}
            <Modal
                visible={
                    !!menuCategory
                }
                transparent
                animationType="fade"
                onRequestClose={() => {
                    setMenuCategory(
                        null,
                    );
                }}
            >
                <Pressable
                    onPress={() => {
                        setMenuCategory(
                            null,
                        );
                    }}
                    className="flex-1 justify-end bg-black/40"
                >
                    <Pressable
                        onPress={() => { }}
                        className="min-h-[36%] rounded-t-3xl bg-white px-4 pb-7 pt-4"
                    >
                        <Text className="text-base font-semibold text-text">
                            {
                                menuCategory?.name
                            }
                        </Text>

                        <Text className="mt-0.5 text-xs text-text-secondary">
                            Chọn thao tác
                        </Text>

                        <View className="mt-3 overflow-hidden rounded-xl border border-border">
                            <Pressable
                                onPress={() => {
                                    const selected =
                                        menuCategory;

                                    setMenuCategory(
                                        null,
                                    );

                                    setEditingCategory(
                                        selected,
                                    );

                                    setFormVisible(
                                        true,
                                    );
                                }}
                                className="flex-row items-center gap-2 border-b border-border px-3 py-3 active:bg-background"
                            >
                                <Edit2
                                    size={17}
                                    color="#2F416D"
                                />

                                <Text className="text-sm font-medium text-text">
                                    Sửa loại dịch vụ
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => {
                                    const selected =
                                        menuCategory;

                                    setMenuCategory(
                                        null,
                                    );

                                    setDeleteCategory(
                                        selected,
                                    );
                                }}
                                className="flex-row items-center gap-2 px-3 py-3 active:bg-danger/5"
                            >
                                <Trash2
                                    size={17}
                                    color="#DC2626"
                                />

                                <Text className="text-sm font-medium text-danger">
                                    Xóa loại dịch vụ
                                </Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <AdminServiceCategoryFormModal
                visible={
                    formVisible
                }
                editingCategory={
                    editingCategory
                }
                onClose={() => {
                    setFormVisible(
                        false,
                    );

                    setEditingCategory(
                        null,
                    );
                }}
                onSubmit={(
                    data,
                ) => {
                    if (
                        editingCategory
                    ) {
                        handleUpdate(
                            data,
                        );

                        return;
                    }

                    handleCreate(data);
                }}
            />

            <AdminServiceCategoryDeleteModal
                visible={
                    !!deleteCategory
                }
                category={
                    deleteCategory
                }
                onClose={() => {
                    setDeleteCategory(
                        null,
                    );
                }}
                onConfirm={
                    handleDelete
                }
            />
        </AdminLayout>
    );
}

function normalizeText(
    value: string,
) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            "",
        );
}
