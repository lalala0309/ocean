import {
    ChevronRight,
} from "lucide-react-native";
import type {
    ReactNode,
} from "react";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminSectionCardProps = {
    title?: string;
    description?: string;
    actionLabel?: string;
    onPressAction?: () => void;
    children: ReactNode;
    className?: string;
};

export default function AdminSectionCard({
    title,
    description,
    actionLabel,
    onPressAction,
    children,
    className = "",
}: AdminSectionCardProps) {
    const hasHeader =
        title ||
        description ||
        actionLabel;

    return (
        <View
            className={`rounded-2xl border border-border bg-white p-4 ${className}`}
        >
            {hasHeader && (
                <View className="mb-4 flex-row items-start justify-between gap-3">
                    <View className="flex-1">
                        {title && (
                            <Text className="text-base font-black text-text">
                                {title}
                            </Text>
                        )}

                        {description && (
                            <Text className="mt-1 text-sm leading-5 text-text-secondary">
                                {description}
                            </Text>
                        )}
                    </View>

                    {actionLabel && (
                        <Pressable
                            onPress={onPressAction}
                            className="flex-row items-center gap-1 py-1 active:opacity-60"
                        >
                            <Text className="text-sm font-bold text-primary">
                                {actionLabel}
                            </Text>

                            <ChevronRight
                                size={16}
                                color="#2F416D"
                            />
                        </Pressable>
                    )}
                </View>
            )}

            {children}
        </View>
    );
}
