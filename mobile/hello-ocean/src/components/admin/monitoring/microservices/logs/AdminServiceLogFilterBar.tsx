import {
    Pressable,
    ScrollView,
    Text,
} from "react-native";

export type ServiceLogLevel =
    | "ALL"
    | "INFO"
    | "WARN"
    | "ERROR";

type Props = {
    value: ServiceLogLevel;

    onChange: (
        value: ServiceLogLevel,
    ) => void;
};

const FILTERS: {
    label: string;
    value: ServiceLogLevel;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "INFO",
            value: "INFO",
        },
        {
            label: "WARN",
            value: "WARN",
        },
        {
            label: "ERROR",
            value: "ERROR",
        },
    ];

export default function AdminServiceLogFilterBar({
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
