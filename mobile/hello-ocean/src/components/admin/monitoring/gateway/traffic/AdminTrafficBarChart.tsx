import {
    Text,
    View,
} from "react-native";

export type TrafficChartPoint = {
    label: string;
    value: number;
};

type Props = {
    data:
    TrafficChartPoint[];
};

export default function AdminTrafficBarChart({
    data,
}: Props) {
    const maxValue =
        Math.max(
            ...data.map(
                (item) =>
                    item.value,
            ),
            1,
        );

    return (
        <View className="rounded-xl border border-border bg-white p-4">
            <View className="h-40 flex-row items-end gap-2">
                {data.map(
                    (item) => {
                        const height =
                            Math.max(
                                10,
                                (item.value /
                                    maxValue) *
                                130,
                            );

                        return (
                            <View
                                key={
                                    item.label
                                }
                                className="flex-1 items-center justify-end"
                            >
                                <Text className="mb-1 text-[9px] text-text-secondary">
                                    {
                                        item.value
                                    }
                                </Text>

                                <View
                                    className="w-full rounded-t-md bg-[#587C8D]"
                                    style={{
                                        height,
                                    }}
                                />

                                <Text
                                    numberOfLines={
                                        1
                                    }
                                    className="mt-2 text-[9px] text-text-secondary"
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
