import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Inbox,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminEmptyStateProps = {
    title?: string;
    description?: string;
    icon?: LucideIcon;
    actionLabel?: string;
    onPressAction?: () => void;
    compact?: boolean;
};

export default function AdminEmptyState({
    title = "Chưa có dữ liệu",
    description = "Hiện chưa có nội dung để hiển thị.",
    icon: Icon = Inbox,
    actionLabel,
    onPressAction,
    compact = false,
}: AdminEmptyStateProps) {
    return (
        <View
            className={`items-center justify-center rounded-2xl border border-dashed border-border bg-white px-6 ${compact
                ? "py-6"
                : "py-10"
                }`}
        >
            <View
                className={`items-center justify-center rounded-2xl bg-sky ${compact
                    ? "h-12 w-12"
                    : "h-16 w-16"
                    }`}
            >
                <Icon
                    size={
                        compact
                            ? 23
                            : 29
                    }
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <Text
                className={`mt-4 text-center font-black text-text ${compact
                    ? "text-base"
                    : "text-lg"
                    }`}
            >
                {title}
            </Text>

            <Text
                className={`mt-2 max-w-[280px] text-center leading-5 text-text-secondary ${compact
                    ? "text-xs"
                    : "text-sm"
                    }`}
            >
                {description}
            </Text>

            {actionLabel && (
                <Pressable
                    onPress={onPressAction}
                    className="mt-5 rounded-xl bg-primary px-5 py-3 active:opacity-80"
                >
                    <Text className="text-sm font-bold text-white">
                        {actionLabel}
                    </Text>
                </Pressable>
            )}
        </View>
    );
}
