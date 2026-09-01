import type {
    TextInputProps,
} from "react-native";

import {
    Text,
    TextInput,
    View,
} from "react-native";

type Props =
    TextInputProps & {
        label: string;

        required?: boolean;

        helper?: string;
    };

export default function AdminSystemNotificationFormField({
    label,
    required = false,
    helper,
    multiline,
    ...props
}: Props) {
    return (
        <View className="gap-2">
            <Text className="text-xs font-medium text-text-secondary">
                {label}

                {required ? (
                    <Text className="text-danger">
                        {" "}*
                    </Text>
                ) : null}
            </Text>

            <TextInput
                {...props}
                multiline={
                    multiline
                }
                textAlignVertical={
                    multiline
                        ? "top"
                        : "center"
                }
                placeholderTextColor="#94A3B8"
                className={
                    multiline
                        ? "min-h-[120px] rounded-xl border border-border bg-white px-4 py-3 text-sm text-text"
                        : "h-12 rounded-xl border border-border bg-white px-4 text-sm text-text"
                }
            />

            {helper ? (
                <Text className="text-[10px] leading-4 text-text-secondary">
                    {helper}
                </Text>
            ) : null}
        </View>
    );
}
