import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    showDivider?: boolean;

    warning?: boolean;
};

export default function AdminMaintenanceInfoRow({
    label,
    value,
    showDivider = true,
    warning = false,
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
                className={`max-w-[68%] text-right text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}
