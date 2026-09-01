import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type AdminAlertFilter =
    | "ALL"
    | "SYSTEM"
    | "SECURITY"
    | "BUSINESS";

type Props = {
    value: AdminAlertFilter;

    onChange: (
        value: AdminAlertFilter,
    ) => void;
};

const FILTERS: {
    value: AdminAlertFilter;
    label: string;
}[] = [
        {
            value: "ALL",
            label: "Tất cả",
        },
        {
            value: "SYSTEM",
            label: "Hệ thống",
        },
        {
            value: "SECURITY",
            label: "Bảo mật",
        },
        {
            value: "BUSINESS",
            label: "Nghiệp vụ",
        },
    ];

export default function AdminAlertFilterBar({
    value,
    onChange,
}: Props) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
                false
            }
        >
            <View className="flex-row gap-2">
                {FILTERS.map(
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
                                className={`rounded-xl border px-4 py-2 ${active
                                    ? "border-primary bg-primary"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-sm font-medium ${active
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
            </View>
        </ScrollView>
    );
}
