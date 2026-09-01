import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type ProviderStoreTab =
    | "INFORMATION"
    | "SERVICES"
    | "CATEGORIES";

type ProviderStoreTabsProps = {
    activeTab: ProviderStoreTab;

    onChangeTab: (
        tab: ProviderStoreTab,
    ) => void;
};

const tabs: {
    key: ProviderStoreTab;
    label: string;
}[] = [
        {
            key: "INFORMATION",
            label: "Thông tin",
        },
        {
            key: "SERVICES",
            label: "Dịch vụ",
        },
        {
            key: "CATEGORIES",
            label: "Danh mục",
        },
    ];

export default function ProviderStoreTabs({
    activeTab,
    onChangeTab,
}: ProviderStoreTabsProps) {
    return (
        <View className="border-b border-border bg-white">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={
                    false
                }
                contentContainerClassName="px-2"
            >
                {tabs.map((tab) => {
                    const isActive =
                        activeTab === tab.key;

                    return (
                        <Pressable
                            key={tab.key}
                            onPress={() => {
                                onChangeTab(
                                    tab.key,
                                );
                            }}
                            className="relative items-center justify-center px-5 py-4 active:bg-background"
                        >
                            <Text
                                className={`text-[15px] font-bold ${isActive
                                    ? "text-primary"
                                    : "text-text-secondary"
                                    }`}
                            >
                                {tab.label}
                            </Text>

                            {isActive && (
                                <View className="absolute bottom-0 left-4 right-4 h-[3px] rounded-full bg-primary" />
                            )}
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}
