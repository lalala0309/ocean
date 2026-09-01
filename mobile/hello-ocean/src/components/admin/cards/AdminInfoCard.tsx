import type {
    LucideIcon,
} from "lucide-react-native";
import type {
    ReactNode,
} from "react";
import {
    Text,
    View,
} from "react-native";

type AdminInfoCardProps = {
    title: string;
    description?: string;
    icon: LucideIcon;
    rightContent?: ReactNode;
    children?: ReactNode;
};

export default function AdminInfoCard({
    title,
    description,
    icon: Icon,
    rightContent,
    children,
}: AdminInfoCardProps) {
    return (
        <View className="rounded-2xl border border-border bg-white p-4">
            <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <Icon
                        size={21}
                        color="#2F416D"
                        strokeWidth={2}
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-base font-bold text-text">
                        {title}
                    </Text>

                    {description && (
                        <Text className="mt-1 text-sm leading-5 text-text-secondary">
                            {description}
                        </Text>
                    )}
                </View>

                {rightContent}
            </View>

            {children && (
                <View className="mt-4 border-t border-border pt-4">
                    {children}
                </View>
            )}
        </View>
    );
}
