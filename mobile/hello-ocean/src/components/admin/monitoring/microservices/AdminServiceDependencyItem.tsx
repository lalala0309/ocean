import {
    ChevronRight,
    GitBranch,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ServiceDependencyStatus =
    | "UP"
    | "DOWN"
    | "DEGRADED"
    | "UNKNOWN";

type Props = {
    name: string;

    type: string;

    status: ServiceDependencyStatus;

    responseTime?: string;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminServiceDependencyItem({
    name,
    type,
    status,
    responseTime,
    showDivider = true,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <GitBranch
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-text"
                >
                    {name}
                </Text>

                <Text className="mt-1 text-[11px] text-text-secondary">
                    {type}

                    {responseTime
                        ? ` · ${responseTime}`
                        : ""}
                </Text>
            </View>

            <StatusBadge
                status={status}
            />

            {onPress && (
                <ChevronRight
                    size={17}
                    color="#64748B"
                />
            )}
        </Pressable>
    );
}

function StatusBadge({
    status,
}: {
    status: ServiceDependencyStatus;
}) {
    const config = {
        UP: {
            label: "UP",
            container:
                "bg-emerald-50",
            text:
                "text-success",
        },

        DOWN: {
            label: "DOWN",
            container:
                "bg-red-50",
            text:
                "text-danger",
        },

        DEGRADED: {
            label: "DEGRADED",
            container:
                "bg-[#587C8D]/10",
            text:
                "text-[#587C8D]",
        },

        UNKNOWN: {
            label: "UNKNOWN",
            container:
                "bg-slate-100",
            text:
                "text-slate-600",
        },
    }[status];

    return (
        <View
            className={`rounded-lg px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-black ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}
