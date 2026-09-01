import {
    ChevronLeft,
} from "lucide-react-native";
import type {
    ReactNode,
} from "react";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminPageHeaderProps = {
    title: string;
    subtitle?: string;
    onBack?: () => void;
    rightContent?: ReactNode;
};

export default function AdminPageHeader({
    title,
    subtitle,
    onBack,
    rightContent,
}: AdminPageHeaderProps) {
    return (
        <View className="border-b border-border bg-primary px-5 py-3">
            <View className="flex-row items-center gap-3">
                {onBack && (
                    <Pressable
                        onPress={onBack}
                        hitSlop={8}
                        className="h-11 w-11 items-center justify-center rounded-xl bg-white/15 active:bg-white/25"
                    >
                        <ChevronLeft
                            size={23}
                            color="#FFFFFF"
                        />
                    </Pressable>
                )}

                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-lg font-black text-white"
                    >
                        {title}
                    </Text>

                    {subtitle && (
                        <Text
                            numberOfLines={1}
                            className="mt-0.5 text-xs text-sky"
                        >
                            {subtitle}
                        </Text>
                    )}
                </View>

                {rightContent}
            </View>
        </View>
    );
}
