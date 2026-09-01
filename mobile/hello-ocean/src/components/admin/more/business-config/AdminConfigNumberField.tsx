import {
    Text,
    TextInput,
    View,
} from "react-native";

type Props = {
    label: string;
    value: string;
    suffix?: string;
    helper?: string;
    placeholder?: string;

    onChangeText: (
        value: string,
    ) => void;
};

export default function AdminConfigNumberField({
    label,
    value,
    suffix,
    helper,
    placeholder,
    onChangeText,
}: Props) {
    return (
        <View className="gap-2">
            <Text className="text-xs font-medium text-text-secondary">
                {label}
            </Text>

            <View className="flex-row items-center rounded-xl border border-border bg-white px-3">
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    keyboardType="numeric"
                    placeholder={placeholder}
                    placeholderTextColor="#94A3B8"
                    className="h-12 flex-1 text-sm text-text"
                />

                {suffix ? (
                    <Text className="ml-2 text-xs text-text-secondary">
                        {suffix}
                    </Text>
                ) : null}
            </View>

            {helper ? (
                <Text className="text-[10px] leading-4 text-text-secondary">
                    {helper}
                </Text>
            ) : null}
        </View>
    );
}
