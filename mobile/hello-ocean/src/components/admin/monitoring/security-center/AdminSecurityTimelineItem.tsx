import {
    Text,
    View,
} from "react-native";

export type SecurityTimelineState =
    | "NORMAL"
    | "WARNING"
    | "CRITICAL"
    | "ACTION";

export type SecurityTimelineData = {
    id: string;

    time: string;

    title: string;

    description: string;

    state:
    SecurityTimelineState;
};

type Props = {
    item:
    SecurityTimelineData;

    showDivider?: boolean;
};

export default function AdminSecurityTimelineItem({
    item,
    showDivider = true,
}: Props) {
    const dotClass =
        getDotClass(
            item.state,
        );

    return (
        <View
            className={`flex-row gap-3 px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="w-[64px]">
                <Text className="text-[10px] text-text-secondary">
                    {
                        item.time
                    }
                </Text>
            </View>

            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <View
                        className={`h-2 w-2 rounded-full ${dotClass}`}
                    />

                    <Text className="text-xs font-medium text-text">
                        {
                            item.title
                        }
                    </Text>
                </View>

                <Text className="mt-1.5 text-[10px] leading-4 text-text-secondary">
                    {
                        item.description
                    }
                </Text>
            </View>
        </View>
    );
}

function getDotClass(
    state:
        SecurityTimelineState,
) {
    if (
        state ===
        "CRITICAL"
    ) {
        return "bg-danger";
    }

    if (
        state ===
        "WARNING"
    ) {
        return "bg-amber-500";
    }

    if (
        state ===
        "ACTION"
    ) {
        return "bg-primary";
    }

    return "bg-success";
}
