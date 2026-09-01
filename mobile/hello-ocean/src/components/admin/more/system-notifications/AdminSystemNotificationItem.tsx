import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminSystemNotificationStatusBadge, {
    type SystemNotificationStatus,
} from "./AdminSystemNotificationStatusBadge";

export type SystemNotificationAudience =
    | "ALL"
    | "USER"
    | "PROVIDER"
    | "STAFF";

export type SystemNotificationItemData = {
    id: string;

    title: string;

    preview: string;

    status:
    SystemNotificationStatus;

    audience:
    SystemNotificationAudience;

    audienceLabel: string;

    timeLabel: string;

    recipientCount?: number;
};

type Props = {
    item:
    SystemNotificationItemData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminSystemNotificationItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text
                            numberOfLines={2}
                            className="flex-1 text-sm font-medium text-text"
                        >
                            {item.title}
                        </Text>

                        <AdminSystemNotificationStatusBadge
                            status={
                                item.status
                            }
                        />
                    </View>

                    <Text
                        numberOfLines={2}
                        className="mt-1.5 text-[11px] leading-5 text-text-secondary"
                    >
                        {item.preview}
                    </Text>

                    <View className="mt-2 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                        <Text className="text-[10px] font-medium text-primary">
                            {
                                item.audienceLabel
                            }
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            •
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            {
                                item.timeLabel
                            }
                        </Text>

                        {item.recipientCount !==
                            undefined ? (
                            <>
                                <Text className="text-[10px] text-text-secondary">
                                    •
                                </Text>

                                <Text className="text-[10px] text-text-secondary">
                                    {
                                        item.recipientCount
                                    }{" "}
                                    người nhận
                                </Text>
                            </>
                        ) : null}
                    </View>
                </View>

                <ChevronRight
                    size={17}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}
