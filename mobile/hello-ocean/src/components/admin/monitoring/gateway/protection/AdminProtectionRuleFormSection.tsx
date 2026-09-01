import type {
    ReactNode,
} from "react";

import {
    Text,
    View,
} from "react-native";

type Props = {
    title: string;

    description?: string;

    children:
    ReactNode;
};

export default function AdminProtectionRuleFormSection({
    title,
    description,
    children,
}: Props) {
    return (
        <View className="mb-5">
            <Text className="text-sm font-semibold text-text">
                {title}
            </Text>

            {description && (
                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            )}

            <View className="mt-3 gap-4">
                {children}
            </View>
        </View>
    );
}
