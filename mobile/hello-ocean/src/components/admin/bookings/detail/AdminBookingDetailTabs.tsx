import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type AdminBookingDetailTab =
    | "OVERVIEW"
    | "TIMELINE"
    | "PAYMENT"
    | "ACCEPTANCE"
    | "INCIDENT";

type Props = {
    activeTab: AdminBookingDetailTab;
    incidentCount?: number;
    hasAcceptance?: boolean;
    onChangeTab: (
        tab: AdminBookingDetailTab,
    ) => void;
};

const tabs: {
    key: AdminBookingDetailTab;
    label: string;
}[] = [
        {
            key: "OVERVIEW",
            label: "Tổng quan",
        },
        {
            key: "TIMELINE",
            label: "Tiến trình",
        },
        {
            key: "PAYMENT",
            label: "Thanh toán",
        },
        {
            key: "ACCEPTANCE",
            label: "Nghiệm thu",
        },
        {
            key: "INCIDENT",
            label: "Sự cố",
        },
    ];

export default function AdminBookingDetailTabs({
    activeTab,
    incidentCount = 0,
    hasAcceptance = false,
    onChangeTab,
}: Props) {
    return (
        <View className="border-b border-border bg-white">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingHorizontal: 8,
                }}
            >
                {tabs.map((tab) => {
                    const active =
                        activeTab === tab.key;

                    return (
                        <Pressable
                            key={tab.key}
                            onPress={() => {
                                onChangeTab(
                                    tab.key,
                                );
                            }}
                            className="relative items-center px-4 py-4 active:bg-background"
                        >
                            <View className="flex-row items-center gap-1">
                                <Text
                                    className={`text-[13px] font-bold ${active
                                        ? "text-primary"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {tab.label}
                                </Text>

                                {tab.key ===
                                    "INCIDENT" &&
                                    incidentCount >
                                    0 && (
                                        <View className="min-w-4 items-center rounded-full bg-danger px-1">
                                            <Text className="text-[9px] font-black text-white">
                                                {
                                                    incidentCount
                                                }
                                            </Text>
                                        </View>
                                    )}

                                {tab.key ===
                                    "ACCEPTANCE" &&
                                    hasAcceptance && (
                                        <View className="h-2 w-2 rounded-full bg-success" />
                                    )}
                            </View>

                            {active && (
                                <View className="absolute bottom-0 left-3 right-3 h-[3px] rounded-full bg-primary" />
                            )}
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}
