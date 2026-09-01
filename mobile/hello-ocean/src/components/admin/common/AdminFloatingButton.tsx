import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Pressable,
    Text,
} from "react-native";

type AdminFloatingButtonProps = {
    icon: LucideIcon;
    label?: string;
    onPress: () => void;
    disabled?: boolean;
};

export default function AdminFloatingButton({
    icon: Icon,
    label,
    onPress,
    disabled = false,
}: AdminFloatingButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            className={`absolute bottom-5 right-5 flex-row items-center gap-2 rounded-2xl bg-primary px-4 py-4 shadow-lg active:opacity-80 ${disabled
                ? "opacity-50"
                : ""
                }`}
        >
            <Icon
                size={21}
                color="#FFFFFF"
                strokeWidth={2.2}
            />

            {label && (
                <Text className="text-sm font-bold text-white">
                    {label}
                </Text>
            )}
        </Pressable>
    );
}
