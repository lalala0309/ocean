import {
    Layers3,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminServiceCategory,
} from "../../../../types/admin/serviceCategory";

import AdminServiceCategoryRow from "./AdminServiceCategoryRow";

type Props = {
    categories: AdminServiceCategory[];

    onPressCategory?: (
        category: AdminServiceCategory,
    ) => void;

    onPressMenu?: (
        category: AdminServiceCategory,
    ) => void;
};

export default function AdminServiceCategoryTable({
    categories,
    onPressCategory,
    onPressMenu,
}: Props) {
    if (categories.length === 0) {
        return (
            <View className="items-center rounded-xl border border-border bg-white px-4 py-8">
                <Layers3
                    size={28}
                    color="#64748B"
                />

                <Text className="mt-2 text-sm font-semibold text-text">
                    Chưa có loại dịch vụ
                </Text>

                <Text className="mt-1 text-center text-xs text-text-secondary">
                    Hệ thống chưa có loại dịch vụ cha nào.
                </Text>
            </View>
        );
    }

    return (
        <View className="overflow-hidden rounded-xl border border-border bg-white">
            {/* Header bảng */}
            <View className="flex-row items-center border-b border-border bg-background px-3 py-2.5">
                <Text className="w-12 text-[10px] font-medium text-text-secondary">
                    Mã
                </Text>

                <Text className="flex-1 text-[10px] font-medium text-text-secondary">
                    Loại dịch vụ
                </Text>

                <Text className="mr-12 text-[10px] font-medium text-text-secondary">
                    Trạng thái
                </Text>
            </View>

            {categories.map(
                (
                    category,
                    index,
                ) => (
                    <AdminServiceCategoryRow
                        key={
                            category.categoryId
                        }
                        category={
                            category
                        }
                        showDivider={
                            index <
                            categories.length -
                            1
                        }
                        onPress={() => {
                            onPressCategory?.(
                                category,
                            );
                        }}
                        onPressMenu={() => {
                            onPressMenu?.(
                                category,
                            );
                        }}
                    />
                ),
            )}
        </View>
    );
}
