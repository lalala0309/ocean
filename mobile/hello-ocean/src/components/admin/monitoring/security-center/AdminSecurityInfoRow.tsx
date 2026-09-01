import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    warning?: boolean;

    showDivider?: boolean;

    selectable?: boolean;
};

export default function AdminSecurityInfoRow({
    label,
    value,
    warning = false,
    showDivider = true,
    selectable = false,
}: Props) {
    return (
        <View
            className={`flex-row items-start justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text
                selectable={
                    selectable
                }
                className={`max-w-[66%] text-right text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}
