import {
    Pressable,
    Text,
    View,
} from "react-native";

export type GatewaySecurityFilter =
    | "ALL"
    | "JWT"
    | "RATE_LIMIT"
    | "ACCESS"
    | "SUSPICIOUS";

type Props = {
    value:
    GatewaySecurityFilter;

    onChange: (
        value:
            GatewaySecurityFilter,
    ) => void;
};

const FILTERS: {
    label: string;
    value:
    GatewaySecurityFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "JWT",
            value: "JWT",
        },
        {
            label: "Rate limit",
            value: "RATE_LIMIT",
        },
        {
            label: "Access",
            value: "ACCESS",
        },
        {
            label: "Bất thường",
            value: "SUSPICIOUS",
        },
    ];

export default function AdminGatewaySecurityFilterBar({
    value,
    onChange,
}: Props) {
    return (
        <View className="flex-row flex-wrap gap-2">
            {FILTERS.map(
                (item) => {
                    const active =
                        value ===
                        item.value;

                    return (
                        <Pressable
                            key={item.value}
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
                                className={`text-[10px] font-medium ${active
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
    );
}
