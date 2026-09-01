import {
    Text,
    View,
} from "react-native";

export type AdminStatusDotVariant =
    | "success"
    | "warning"
    | "danger"
    | "neutral";

type AdminStatusDotProps = {
    label?: string;
    variant?: AdminStatusDotVariant;
    compact?: boolean;
};

const dotClasses: Record<
    AdminStatusDotVariant,
    string
> = {
    success: "bg-success",
    warning: "bg-amber-500",
    danger: "bg-danger",
    neutral: "bg-text-secondary",
};

const textClasses: Record<
    AdminStatusDotVariant,
    string
> = {
    success: "text-success",
    warning: "text-amber-700",
    danger: "text-danger",
    neutral: "text-text-secondary",
};

export default function AdminStatusDot({
    label,
    variant = "neutral",
    compact = false,
}: AdminStatusDotProps) {
    return (
        <View className="flex-row items-center gap-2">
            <View
                className={`rounded-full ${compact
                    ? "h-2 w-2"
                    : "h-2.5 w-2.5"
                    } ${dotClasses[variant]}`}
            />

            {label && (
                <Text
                    className={`font-semibold ${compact
                        ? "text-[10px]"
                        : "text-xs"
                        } ${textClasses[variant]}`}
                >
                    {label}
                </Text>
            )}
        </View>
    );
}
