import {
    Text,
    View,
} from "react-native";

export type AdminBadgeVariant =
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "neutral";

type AdminBadgeProps = {
    label: string;
    variant?: AdminBadgeVariant;
    compact?: boolean;
};

const variantClasses: Record<
    AdminBadgeVariant,
    {
        container: string;
        text: string;
    }
> = {
    primary: {
        container:
            "border-primary/20 bg-primary/10",
        text: "text-primary",
    },

    success: {
        container:
            "border-success/20 bg-success/10",
        text: "text-success",
    },

    warning: {
        container:
            "border-amber-200 bg-amber-50",
        text: "text-amber-700",
    },

    danger: {
        container:
            "border-danger/20 bg-danger/10",
        text: "text-danger",
    },

    info: {
        container:
            "border-sky bg-sky/40",
        text: "text-primary",
    },

    neutral: {
        container:
            "border-border bg-background",
        text: "text-text-secondary",
    },
};

export default function AdminBadge({
    label,
    variant = "neutral",
    compact = false,
}: AdminBadgeProps) {
    const classes =
        variantClasses[variant];

    return (
        <View
            className={`self-start rounded-lg border ${compact
                ? "px-2 py-0.5"
                : "px-2.5 py-1"
                } ${classes.container}`}
        >
            <Text
                numberOfLines={1}
                className={`font-bold ${compact
                    ? "text-[10px]"
                    : "text-xs"
                    } ${classes.text}`}
            >
                {label}
            </Text>
        </View>
    );
}
