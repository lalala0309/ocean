import {
    AlertTriangle,
} from "lucide-react-native";
import {
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminServiceCategory,
} from "../../../../types/admin/serviceCategory";

type Props = {
    visible: boolean;

    category:
    | AdminServiceCategory
    | null;

    onClose: () => void;

    onConfirm: () => void;
};

export default function AdminServiceCategoryDeleteModal({
    visible,
    category,
    onClose,
    onConfirm,
}: Props) {
    if (!category) {
        return null;
    }

    const cannotDelete =
        category.partnerCount > 0;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 items-center justify-center bg-black/40 px-5">
                <View className="w-full rounded-2xl bg-white p-4">
                    <View className="items-center">
                        <View
                            className={`h-12 w-12 items-center justify-center rounded-full ${cannotDelete
                                ? "bg-warning/10"
                                : "bg-danger/10"
                                }`}
                        >
                            <AlertTriangle
                                size={23}
                                color={
                                    cannotDelete
                                        ? "#D97706"
                                        : "#DC2626"
                                }
                            />
                        </View>

                        <Text className="mt-3 text-base font-semibold text-text">
                            {cannotDelete
                                ? "Không thể xóa"
                                : "Xóa loại dịch vụ?"}
                        </Text>

                        <Text className="mt-1 text-center text-sm leading-5 text-text-secondary">
                            {cannotDelete
                                ? `"${category.name}" đang có ${category.partnerCount} nhà cung cấp sử dụng.`
                                : `Bạn có chắc muốn xóa "${category.name}" khỏi hệ thống?`}
                        </Text>
                    </View>

                    {cannotDelete ? (
                        <Pressable
                            onPress={
                                onClose
                            }
                            className="mt-4 items-center rounded-xl bg-primary py-3"
                        >
                            <Text className="text-sm font-semibold text-white">
                                Đóng
                            </Text>
                        </Pressable>
                    ) : (
                        <View className="mt-4 flex-row gap-2">
                            <Pressable
                                onPress={
                                    onClose
                                }
                                className="flex-1 items-center rounded-xl border border-border py-3"
                            >
                                <Text className="text-sm font-medium text-text-secondary">
                                    Hủy
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={
                                    onConfirm
                                }
                                className="flex-1 items-center rounded-xl bg-danger py-3"
                            >
                                <Text className="text-sm font-semibold text-white">
                                    Xóa
                                </Text>
                            </Pressable>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
}
