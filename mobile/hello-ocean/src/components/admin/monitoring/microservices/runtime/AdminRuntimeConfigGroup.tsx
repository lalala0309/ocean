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

    children: ReactNode;
};

export default function AdminRuntimeConfigGroup({
    title,
    description,
    children,
}: Props) {
    return (
        <View className="mb-5">
            <View className="mb-2">
                <Text className="text-sm font-bold text-text">
                    {title}
                </Text>

                {description && (
                    <Text className="mt-1 text-xs leading-5 text-text-secondary">
                        {description}
                    </Text>
                )}
            </View>

            <View className="overflow-hidden rounded-xl border border-border bg-white">
                {children}
            </View>
        </View>
    );
}
