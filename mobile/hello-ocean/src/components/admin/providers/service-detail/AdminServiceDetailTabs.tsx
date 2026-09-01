import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminServiceDetailTab =
    | "INFORMATION"
    | "PACKAGES"
    | "REVIEWS";

type Props = {
    activeTab: AdminServiceDetailTab;
    packageCount: number;
    reviewCount: number;
    onChangeTab: (
        tab: AdminServiceDetailTab,
    ) => void;
};

const tabs: {
    key: AdminServiceDetailTab;
    label: string;
}[] = [
        {
            key: "INFORMATION",
            label: "Thông tin",
        },
        {
            key: "PACKAGES",
            label: "Gói dịch vụ",
        },
        {
            key: "REVIEWS",
            label: "Đánh giá",
        },
    ];

export default function AdminServiceDetailTabs({
    activeTab,
    packageCount,
    reviewCount,
    onChangeTab,
}: Props) {
    const getCount = (
        tab: AdminServiceDetailTab,
    ) => {
        if (tab === "PACKAGES") {
            return packageCount;
        }

        if (tab === "REVIEWS") {
            return reviewCount;
        }

        return null;
    };

    return (
        <View className="border-b border-border bg-white">
            <View className="flex-row">
                {tabs.map((tab) => {
                    const active =
                        activeTab === tab.key;

                    const count =
                        getCount(tab.key);

                    return (
                        <Pressable
                            key={tab.key}
                            onPress={() => {
                                onChangeTab(
                                    tab.key,
                                );
                            }}
                            className="relative flex-1 items-center justify-center px-2 py-4 active:bg-background"
                        >
                            <View className="flex-row items-center gap-1">
                                <Text
                                    className={`text-sm font-bold ${active
                                        ? "text-primary"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {tab.label}
                                </Text>

                                {count !== null && (
                                    <Text
                                        className={`text-[11px] font-semibold ${active
                                            ? "text-primary"
                                            : "text-text-secondary"
                                            }`}
                                    >
                                        {count}
                                    </Text>
                                )}
                            </View>

                            {active && (
                                <View className="absolute bottom-0 h-[3px] w-14 rounded-full bg-primary" />
                            )}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
