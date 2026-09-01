import {
    Pressable,
    ScrollView,
    Text,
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
};

const ITEMS: {
    value: TrafficTimeRange;
    label: string;
}[] = [
        {
            value: "1H",
            label: "1 giờ",
        },
        {
            value: "24H",
            label: "24 giờ",
        },
        {
            value: "7D",
            label: "7 ngày",
        },
        {
            value: "30D",
            label: "30 ngày",
        },
    ];

export default function AdminTrafficTimeRange({
    value,
    onChange,
}: Props) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
                false
            }
            contentContainerStyle={{
                gap: 8,
            }}
        >
            {ITEMS.map(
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
                            className={`rounded-lg border px-4 py-2 ${active
                                ? "border-[#587C8D] bg-[#587C8D]"
                                : "border-border bg-white"
                                }`}
                        >
                            <Text
                                className={`text-xs font-semibold ${active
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
    );
}
