import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    valueClassName?: string;

    showDivider?: boolean;
};

export default function AdminProtectionRuleInfoRow({
    label,
    value,
    valueClassName = "text-text",
    showDivider = true,
}: Props) {
    return (
        <View
            className={`flex-row items-start justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="flex-1 text-xs font-medium text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={3}
                className={`max-w-[62%] text-right text-sm font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}
