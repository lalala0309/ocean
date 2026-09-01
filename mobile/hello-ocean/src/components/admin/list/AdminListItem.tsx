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

type AdminListItemProps = {
    title: string;
    description?: string;
    leading?: ReactNode;
    trailing?: ReactNode;
    meta?: ReactNode;

    onPress?: () => void;

    showChevron?: boolean;
    showDivider?: boolean;
    disabled?: boolean;
    compact?: boolean;
};

export default function AdminListItem({
    title,
    description,
    leading,
    trailing,
    meta,
    onPress,
    showChevron = true,
    showDivider = true,
    disabled = false,
    compact = false,
}: AdminListItemProps) {
    return (
        <Pressable
            onPress={() => {
                console.log(
                    "ADMIN LIST ITEM PRESSED:",
                    title,
                );

                onPress?.();
            }}
            disabled={disabled}
            android_ripple={{
                color: "#F5EFEB",
            }}
            className={`flex-row items-center gap-3 px-4 ${compact
                ? "py-3"
                : "py-4"
                } ${showDivider
                    ? "border-b border-border"
                    : ""
                } ${disabled
                    ? "opacity-50"
                    : "active:bg-cream"
                }`}
        >
            {leading}

            <View
                pointerEvents="none"
                className="flex-1"
            >
                <Text
                    numberOfLines={1}
                    className="text-[15px] font-bold text-text"
                >
                    {title}
                </Text>

                {description && (
                    <Text
                        numberOfLines={2}
                        className="mt-1 text-xs leading-5 text-text-secondary"
                    >
                        {description}
                    </Text>
                )}

                {meta && (
                    <View className="mt-2">
                        {meta}
                    </View>
                )}
            </View>

            {trailing && (
                <View pointerEvents="none">
                    {trailing}
                </View>
            )}

            {showChevron &&
                onPress && (
                    <ChevronRight
                        size={18}
                        color="#64748B"
                    />
                )}
        </Pressable>
    );
}
