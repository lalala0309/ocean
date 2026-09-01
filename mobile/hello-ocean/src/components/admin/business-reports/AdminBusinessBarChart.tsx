import {
    Text,
    View,
} from "react-native";

export type BusinessChartItem = {
    label: string;

    value: number;

    displayValue?: string;
};

type Props = {
    data:
    BusinessChartItem[];

    maxValue?: number;
};

export default function AdminBusinessBarChart({
    data,
    maxValue,
}: Props) {
    const calculatedMax =
        maxValue ??
        Math.max(
            ...data.map(
                (item) =>
                    item.value,
            ),
            1,
        );

    return (
        <View className="rounded-2xl border border-border bg-white px-4 py-5">
            <View className="h-44 flex-row items-end justify-between gap-2">
                {data.map(
                    (item) => {
                        const height =
                            Math.max(
                                8,
                                (item.value /
                                    calculatedMax) *
                                130,
                            );

                        return (
                            <View
                                key={
                                    item.label
                                }
                                className="flex-1 items-center"
                            >
                                <Text
                                    numberOfLines={
                                        1
                                    }
                                    className="mb-2 text-[9px] font-bold text-text-secondary"
                                >
                                    {item.displayValue ??
                                        item.value}
                                </Text>

                                <View
                                    className="w-full max-w-8 rounded-t-lg"
                                    style={{
                                        height,
                                        backgroundColor:
                                            "#587C8D",
                                    }}
                                />

                                <Text
                                    numberOfLines={
                                        1
                                    }
                                    className="mt-2 text-[10px] font-semibold text-text-secondary"
                                >
                                    {
                                        item.label
                                    }
                                </Text>
                            </View>
                        );
                    },
                )}
            </View>
        </View>
    );
}
