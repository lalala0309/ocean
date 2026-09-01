import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type SecurityFilter =
    | "ALL"
    | "AUTH"
    | "SESSION"
    | "TOKEN"
    | "ATTACK";

type Props = {
    value: SecurityFilter;
    onChange: (
        value: SecurityFilter,
    ) => void;
};

const FILTERS: {
    value: SecurityFilter;
    label: string;
}[] = [
        {
            value: "ALL",
            label: "Tất cả",
        },
        {
            value: "AUTH",
            label: "Đăng nhập",
        },
        {
            value: "SESSION",
            label: "Session",
        },
        {
            value: "TOKEN",
            label: "Token",
        },
        {
            value: "ATTACK",
            label: "Request",
        },
    ];

export default function AdminSecurityFilterBar({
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
                                className={`rounded-full border px-3.5 py-2 ${active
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
