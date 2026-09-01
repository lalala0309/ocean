import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminQuickActionProps = {
    title: string;
    icon: LucideIcon;
    badge?: number;
    onPress?: () => void;
    widthClassName?: string;
};

export default function AdminQuickAction({
    title,
    icon: Icon,
    badge,
    onPress,
    widthClassName = "w-1/4",
}: AdminQuickActionProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`${widthClassName} items-center px-1 active:opacity-60`}
        >
            <View className="relative h-12 w-12 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={21}
                    color="#2F416D"
                    strokeWidth={2}
                />

                {!!badge && badge > 0 && (
                    <View className="absolute -right-1.5 -top-1.5 min-w-[18px] items-center rounded-full bg-danger px-1">
                        <Text className="text-[10px] font-black text-white">
                            {badge > 99
                                ? "99+"
                                : badge}
                        </Text>
                    </View>
                )}
            </View>

            <Text
                numberOfLines={2}
                className="mt-2 min-h-[34px] text-center text-[11px] font-semibold leading-4 text-text"
            >
                {title}
            </Text>
        </Pressable>
    );
}
