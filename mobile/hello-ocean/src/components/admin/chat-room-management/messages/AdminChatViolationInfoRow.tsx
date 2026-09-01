import {
    Text,
    View,
} from "react-native";

type Props = {
    label: string;
    value: string;
    showDivider?: boolean;
};

export default function AdminChatViolationInfoRow({
    label,
    value,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`flex-row items-start justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={2}
                className="max-w-[62%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}
