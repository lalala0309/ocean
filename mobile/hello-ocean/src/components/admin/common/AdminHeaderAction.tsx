import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminHeaderActionProps = {
    icon: LucideIcon;
    onPress: () => void;
    badge?: number;
    disabled?: boolean;
};

export default function AdminHeaderAction({
    icon: Icon,
    onPress,
    badge,
    disabled = false,
}: AdminHeaderActionProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            hitSlop={8}
            className={`relative h-11 w-11 items-center justify-center rounded-xl bg-white/15 active:bg-white/25 ${disabled
                ? "opacity-50"
                : ""
                }`}
        >
            <Icon
                size={21}
                color="#FFFFFF"
                strokeWidth={2.2}
            />

            {!!badge && badge > 0 && (
                <View className="absolute -right-1 -top-1 min-w-[18px] items-center rounded-full bg-danger px-1">
                    <Text className="text-[9px] font-black text-white">
                        {badge > 99
                            ? "99+"
                            : badge}
                    </Text>
                </View>
            )}
        </Pressable>
    );
}
