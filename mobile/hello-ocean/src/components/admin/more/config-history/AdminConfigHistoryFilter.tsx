import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    ConfigHistoryModule,
} from "./AdminConfigHistoryItem";

export type ConfigHistoryFilterValue =
    | "ALL"
    | ConfigHistoryModule;

type Props = {
    value:
    ConfigHistoryFilterValue;

    onChange: (
        value: ConfigHistoryFilterValue,
    ) => void;
};

const OPTIONS: {
    value:
    ConfigHistoryFilterValue;

    label: string;
}[] = [
        {
            value: "ALL",
            label: "Tất cả",
        },
        {
            value: "BOOKING",
            label: "Booking",
        },
        {
            value: "PAYMENT",
            label: "Thanh toán",
        },
        {
            value: "REFUND",
            label: "Hoàn tiền",
        },
        {
            value: "REPUTATION",
            label: "Uy tín",
        },
        {
            value: "SECURITY",
            label: "Bảo mật",
        },
    ];

export default function AdminConfigHistoryFilter({
    value,
    onChange,
}: Props) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
        >
            <View className="flex-row gap-2">
                {OPTIONS.map(
                    (item) => {
                        const active =
                            value ===
                            item.value;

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
                                className={`rounded-xl border px-3.5 py-2 ${active
                                    ? "border-primary bg-primary"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-xs font-medium ${active
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {item.label}
                                </Text>
                            </Pressable>
                        );
                    },
                )}
            </View>
        </ScrollView>
    );
}
