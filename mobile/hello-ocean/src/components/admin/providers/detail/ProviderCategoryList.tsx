import {
    ChevronRight,
    Layers3,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    ProviderService,
    ProviderServiceCategory,
} from "../../../../types/admin/providerDetail";

type ProviderCategoryListProps = {
    categories: ProviderServiceCategory[];
    services: ProviderService[];

    onPressCategory: (
        category: ProviderServiceCategory,
    ) => void;
};

export default function ProviderCategoryList({
    categories,
    services,
    onPressCategory,
}: ProviderCategoryListProps) {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            {categories.map(
                (
                    category,
                    index,
                ) => {
                    const serviceCount =
                        services.filter(
                            (service) =>
                                service.categoryId ===
                                category.categoryId,
                        ).length;

                    return (
                        <Pressable
                            key={
                                category.categoryId
                            }
                            onPress={() => {
                                onPressCategory(
                                    category,
                                );
                            }}
                            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${index <
                                categories.length -
                                1
                                ? "border-b border-border"
                                : ""
                                }`}
                        >
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                                <Layers3
                                    size={21}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="flex-1">
                                <Text
                                    numberOfLines={1}
                                    className="text-[15px] font-bold text-text"
                                >
                                    {
                                        category.categoryName
                                    }
                                </Text>

                                <Text className="mt-1 text-xs text-text-secondary">
                                    {
                                        serviceCount
                                    }{" "}
                                    dịch vụ
                                </Text>
                            </View>

                            <ChevronRight
                                size={19}
                                color="#64748B"
                            />
                        </Pressable>
                    );
                },
            )}
        </View>
    );
}
