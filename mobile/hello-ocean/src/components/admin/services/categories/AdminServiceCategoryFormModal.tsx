import {
    X,
} from "lucide-react-native";
import {
    useEffect,
    useState,
} from "react";
import {
    Modal,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    AdminServiceCategory,
} from "../../../../types/admin/serviceCategory";

type Props = {
    visible: boolean;

    editingCategory?:
    | AdminServiceCategory
    | null;

    onClose: () => void;

    onSubmit: (data: {
        name: string;
        description: string;
    }) => void;
};

export default function AdminServiceCategoryFormModal({
    visible,
    editingCategory = null,
    onClose,
    onSubmit,
}: Props) {
    const [
        name,
        setName,
    ] = useState("");

    const [
        description,
        setDescription,
    ] = useState("");

    useEffect(() => {
        if (!visible) {
            return;
        }

        setName(
            editingCategory?.name ??
            "",
        );

        setDescription(
            editingCategory
                ?.description ?? "",
        );
    }, [
        visible,
        editingCategory,
    ]);

    const handleSubmit = () => {
        if (!name.trim()) {
            return;
        }

        onSubmit({
            name: name.trim(),
            description:
                description.trim(),
        });
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="min-h-[62%] rounded-t-3xl bg-white px-4 pb-7 pt-4">
                    <View className="flex-row items-center gap-2">
                        <View className="flex-1">
                            <Text className="text-lg font-semibold text-text">
                                {editingCategory
                                    ? "Sửa loại dịch vụ"
                                    : "Thêm loại dịch vụ"}
                            </Text>

                            <Text className="mt-0.5 text-xs text-text-secondary">
                                {editingCategory
                                    ? "Cập nhật thông tin loại dịch vụ"
                                    : "Tạo loại hình dịch vụ mới"}
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onClose
                            }
                            hitSlop={8}
                            className="h-9 w-9 items-center justify-center rounded-lg bg-background"
                        >
                            <X
                                size={18}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <View className="mt-4">
                        <Text className="text-xs font-medium text-text">
                            Tên loại dịch vụ
                        </Text>

                        <TextInput
                            value={name}
                            onChangeText={
                                setName
                            }
                            placeholder="Nhập tên loại dịch vụ"
                            placeholderTextColor="#94A3B8"
                            className="mt-1.5 rounded-xl border border-border bg-white px-3 py-3 text-sm text-text"
                        />
                    </View>

                    <View className="mt-3">
                        <Text className="text-xs font-medium text-text">
                            Mô tả
                        </Text>

                        <TextInput
                            value={
                                description
                            }
                            onChangeText={
                                setDescription
                            }
                            placeholder="Nhập mô tả loại dịch vụ"
                            placeholderTextColor="#94A3B8"
                            multiline
                            textAlignVertical="top"
                            className="mt-1.5 min-h-28 rounded-xl border border-border bg-white px-3 py-3 text-sm text-text"
                        />
                    </View>

                    <View className="mt-4 flex-row gap-2">
                        <Pressable
                            onPress={
                                onClose
                            }
                            className="flex-1 items-center rounded-xl border border-border bg-white py-3 active:bg-background"
                        >
                            <Text className="text-sm font-medium text-text-secondary">
                                Hủy
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={
                                handleSubmit
                            }
                            className="flex-[1.4] items-center rounded-xl bg-primary py-3 active:opacity-85"
                        >
                            <Text className="text-sm font-semibold text-white">
                                {editingCategory
                                    ? "Cập nhật"
                                    : "Thêm mới"}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
