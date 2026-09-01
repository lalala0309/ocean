import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    showDivider?: boolean;
};

export default function AdminProfileReadOnlyRow({
    label,
    value,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`flex-row items-center justify-between gap-4 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="text-xs font-medium text-text">
                {value}
            </Text>
        </View>
    );
}
