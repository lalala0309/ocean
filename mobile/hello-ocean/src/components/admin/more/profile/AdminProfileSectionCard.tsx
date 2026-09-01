import type {
    ReactNode,
} from "react";

import {
    Text,
    View,
} from "react-native";

type Props = {
    title?: string;
    description?: string;
    children: ReactNode;
};

export default function AdminProfileSectionCard({
    title,
    description,
    children,
}: Props) {
    return (
        <View className="rounded-2xl border border-border bg-white">
            {title || description ? (
                <View className="border-b border-border px-4 py-3.5">
                    {title ? (
                        <Text className="text-sm font-semibold text-text">
                            {title}
                        </Text>
                    ) : null}

                    {description ? (
                        <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                            {description}
                        </Text>
                    ) : null}
                </View>
            ) : null}

            {children}
        </View>
    );
}
