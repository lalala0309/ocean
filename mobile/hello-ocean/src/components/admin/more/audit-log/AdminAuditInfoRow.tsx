import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    selectable?: boolean;

    showDivider?: boolean;
};

export default function AdminAuditInfoRow({
    label,
    value,
    selectable = false,
    showDivider = true,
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
                className="max-w-[68%] text-right text-xs font-medium text-text"
            >
                {value}
            </Text>
        </View>
    );
}
