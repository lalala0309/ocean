import type {
    ReactNode,
} from "react";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminSectionProps = {
    title: string;
    description?: string;
    actionLabel?: string;
    onPressAction?: () => void;
    children: ReactNode;
};

export default function AdminSection({
    title,
    description,
    actionLabel,
    onPressAction,
    children,
}: AdminSectionProps) {
    return (
        <View className="mb-6">
            <View className="mb-3 flex-row items-end justify-between">
                <View className="mr-4 flex-1">
                    <Text className="text-lg font-bold text-text">
                        {title}
                    </Text>

                    {description && (
                        <Text className="mt-1 text-sm leading-5 text-text-secondary">
                            {description}
                        </Text>
                    )}
                </View>

                {actionLabel && (
                    <Pressable onPress={onPressAction}>
                        <Text className="font-semibold text-primary">
                            {actionLabel}
                        </Text>
                    </Pressable>
                )}
            </View>

            {children}
        </View>
    );
}
