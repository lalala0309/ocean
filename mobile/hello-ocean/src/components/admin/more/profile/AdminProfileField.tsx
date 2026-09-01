import {
    Text,
    TextInput,
    View,
} from "react-native";

type Props = {
    label: string;

    value: string;

    placeholder: string;

    keyboardType?:
    | "default"
    | "email-address"
    | "phone-pad";

    autoCapitalize?:
    | "none"
    | "sentences"
    | "words"
    | "characters";

    showDivider?: boolean;

    onChangeText: (
        value: string,
    ) => void;
};

export default function AdminProfileField({
    label,
    value,
    placeholder,
    keyboardType = "default",
    autoCapitalize = "sentences",
    showDivider = true,
    onChangeText,
}: Props) {
    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="mb-2 text-xs font-medium text-text-secondary">
                {label}
            </Text>

            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#94A3B8"
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-text"
            />
        </View>
    );
}
