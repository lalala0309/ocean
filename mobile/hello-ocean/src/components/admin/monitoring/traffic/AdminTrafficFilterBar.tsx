import {
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type TrafficTimeRange =
    | "1H"
    | "24H"
    | "7D"
    | "30D";

type Props = {
    value: TrafficTimeRange;

    onChange: (
        value: TrafficTimeRange,
    ) => void;

    onOpenFilters: () => void;

    activeFilterCount?: number;
};

const TIMES: {
    label: string;
    value: TrafficTimeRange;
}[] = [
        {
            label: "1 giờ",
            value: "1H",
        },
        {
            label: "24 giờ",
            value: "24H",
        },
        {
            label: "7 ngày",
            value: "7D",
        },
        {
            label: "30 ngày",
            value: "30D",
        },
    ];

export default function AdminTrafficFilterBar({
    value,
    onChange,
    onOpenFilters,
    activeFilterCount = 0,
}: Props) {
    return (
        <View className="flex-row items-center gap-2">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="flex-1"
                contentContainerStyle={{
                    gap: 7,
                }}
            >
                {TIMES.map(
                    (item) => {
                        const active =
                            item.value ===
                            value;

                        return (
                            <Pressable
                                key={
                                    item.value
                                }
                                onPress={() => {
                                    onChange(
                                        item.value,
                                    );
                                }}
                                className={`rounded-md border px-3 py-2 ${active
                                    ? "border-[#587C8D] bg-[#587C8D]"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-[11px] font-semibold ${active
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {
                                        item.label
                                    }
                                </Text>
                            </Pressable>
                        );
                    },
                )}
            </ScrollView>

            <Pressable
                onPress={
                    onOpenFilters
                }
                className="relative h-9 w-10 items-center justify-center rounded-md border border-border bg-white active:bg-cream"
            >
                <SlidersHorizontal
                    size={16}
                    color="#587C8D"
                />

                {activeFilterCount >
                    0 && (
                        <View className="absolute -right-1 -top-1 min-w-4 items-center justify-center rounded-full bg-[#587C8D] px-1">
                            <Text className="text-[8px] font-bold text-white">
                                {
                                    activeFilterCount
                                }
                            </Text>
                        </View>
                    )}
            </Pressable>
        </View>
    );
}
