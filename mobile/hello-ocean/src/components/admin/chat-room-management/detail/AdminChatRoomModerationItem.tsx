import {
    AlertTriangle,
    ChevronRight,
    Flag,
    ShieldAlert,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ModerationIssueType =
    | "FLAGGED"
    | "REPORTED"
    | "OFF_PLATFORM";

type Props = {
    id: string;
    type: ModerationIssueType;
    title: string;
    description: string;
    time: string;
    showDivider?: boolean;
    onPress?: () => void;
};

export default function AdminChatRoomModerationItem({
    id,
    type,
    title,
    description,
    time,
    showDivider = true,
    onPress,
}: Props) {
    const Icon =
        type === "REPORTED"
            ? Flag
            : type === "OFF_PLATFORM"
                ? AlertTriangle
                : ShieldAlert;

    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-start gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
                <Icon
                    size={19}
                    color="#D97706"
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-[11px] font-bold text-text-secondary">
                        {id}
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        {time}
                    </Text>
                </View>

                <Text className="mt-1 text-sm font-bold text-text">
                    {title}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1 text-xs leading-5 text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            <ChevronRight
                size={17}
                color="#64748B"
            />
        </Pressable>
    );
}
