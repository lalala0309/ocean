import {
    ChevronRight,
    MoreVertical,
    Store,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminServiceCategory,
} from "../../../../types/admin/serviceCategory";

type Props = {
    category: AdminServiceCategory;

    showDivider?: boolean;

    onPress?: () => void;

    onPressMenu?: () => void;
};

export default function AdminServiceCategoryRow({
    category,
    showDivider = true,
    onPress,
    onPressMenu,
}: Props) {
    const active =
        category.status === "ACTIVE";

    return (
        <View
            className={`flex-row items-center px-3 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            {/* Nội dung chính */}
            <Pressable
                onPress={onPress}
                className="flex-1 flex-row items-center gap-2 active:opacity-70"
            >
                <View className="w-12">
                    <Text className="text-xs font-medium text-primary">
                        DV
                        {String(
                            category.categoryId,
                        ).padStart(2, "0")}
                    </Text>
                </View>

                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-sm font-semibold text-text"
                    >
                        {category.name}
                    </Text>

                    {!!category.description && (
                        <Text
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            className="mt-0.5 text-[10px] text-text-secondary"
                        >
                            {
                                category.description
                            }
                        </Text>
                    )}

                    <View className="mt-1.5 flex-row items-center gap-1">
                        <Store
                            size={12}
                            color="#64748B"
                        />

                        <Text className="text-[10px] text-text-secondary">
                            {
                                category.partnerCount
                            }{" "}
                            nhà cung cấp
                        </Text>
                    </View>
                </View>

                <View
                    className={`rounded-full px-2 py-1 ${active
                        ? "bg-success/10"
                        : "bg-background"
                        }`}
                >
                    <Text
                        className={`text-[9px] font-medium ${active
                            ? "text-success"
                            : "text-text-secondary"
                            }`}
                    >
                        {active
                            ? "Hoạt động"
                            : "Đã tắt"}
                    </Text>
                </View>

                <ChevronRight
                    size={17}
                    color="#94A3B8"
                />
            </Pressable>

            {/* Menu */}
            <Pressable
                onPress={onPressMenu}
                hitSlop={8}
                className="ml-1 h-9 w-9 items-center justify-center rounded-lg active:bg-background"
            >
                <MoreVertical
                    size={18}
                    color="#64748B"
                />
            </Pressable>
        </View>
    );
}
