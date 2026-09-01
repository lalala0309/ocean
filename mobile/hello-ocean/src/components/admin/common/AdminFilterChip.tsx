import {
    Pressable,
    Text,
} from "react-native";

type AdminFilterChipProps = {
    label: string;
    active?: boolean;
    count?: number;
    onPress?: () => void;
};

export default function AdminFilterChip({
    label,
    active = false,
    count,
    onPress,
}: AdminFilterChipProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-2 rounded-xl border px-4 py-2 active:opacity-70 ${active
                ? "border-primary bg-primary"
                : "border-border bg-white"
                }`}
        >
            <Text
                className={`text-sm font-bold ${active
                    ? "text-white"
                    : "text-text-secondary"
                    }`}
            >
                {label}
            </Text>

            {typeof count === "number" && (
                <Text
                    className={`text-xs font-black ${active
                        ? "text-sky"
                        : "text-primary"
                        }`}
                >
                    {count}
                </Text>
            )}
        </Pressable>
    );
}
