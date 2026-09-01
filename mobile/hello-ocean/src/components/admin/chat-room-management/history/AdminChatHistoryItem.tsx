import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Ban,
    ChevronRight,
    Flag,
    MessageCircleMore,
    MessageSquareText,
    ShieldAlert,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ChatHistoryTargetType =
    | "ROOM"
    | "MESSAGE"
    | "REPORT"
    | "RESTRICTION"
    | "USER"
    | "PROVIDER";

export type AdminChatHistoryItemData = {
    id: string;

    targetType:
    ChatHistoryTargetType;

    targetId:
    string | number;

    targetLabel: string;

    action: string;

    description: string;

    adminName: string;

    time: string;
};

type Props = {
    item:
    AdminChatHistoryItemData;

    onPress?: () => void;
};

export default function AdminChatHistoryItem({
    item,
    onPress,
}: Props) {
    const Icon =
        getHistoryIcon(
            item.targetType,
        );

    return (
        <Pressable
            onPress={onPress}
            className="mb-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <Icon
                        size={20}
                        color="#2F416D"
                        strokeWidth={2}
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-sm font-black text-text">
                                {
                                    item.action
                                }
                            </Text>

                            <Text className="mt-1 text-xs font-bold text-primary">
                                {
                                    item.targetLabel
                                }
                            </Text>
                        </View>

                        <Text className="text-[10px] font-semibold text-text-secondary">
                            {item.time}
                        </Text>
                    </View>

                    <Text
                        numberOfLines={2}
                        className="mt-3 text-xs leading-5 text-text-secondary"
                    >
                        {
                            item.description
                        }
                    </Text>

                    <View className="mt-3 flex-row items-center border-t border-border pt-3">
                        <Text className="flex-1 text-[11px] text-text-secondary">
                            Thực hiện bởi{" "}
                            <Text className="font-bold text-text">
                                {
                                    item.adminName
                                }
                            </Text>
                        </Text>

                        <ChevronRight
                            size={18}
                            color="#64748B"
                        />
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

function getHistoryIcon(
    type: ChatHistoryTargetType,
): LucideIcon {
    switch (type) {
        case "ROOM":
            return MessageCircleMore;

        case "MESSAGE":
            return MessageSquareText;

        case "REPORT":
            return Flag;

        case "RESTRICTION":
            return Ban;

        case "USER":
        case "PROVIDER":
            return UserRound;

        default:
            return ShieldAlert;
    }
}
