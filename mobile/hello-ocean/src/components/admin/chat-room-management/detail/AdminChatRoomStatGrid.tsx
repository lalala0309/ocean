import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

export type ChatRoomStatItem = {
    label: string;
    value: string;
    description?: string;
    icon: LucideIcon;
};

type Props = {
    items: ChatRoomStatItem[];
};

export default function AdminChatRoomStatGrid({
    items,
}: Props) {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            <View className="flex-row border-b border-border">
                <StatItem
                    item={items[0]}
                    showRightDivider
                />

                <StatItem
                    item={items[1]}
                />
            </View>

            <View className="flex-row">
                <StatItem
                    item={items[2]}
                    showRightDivider
                />

                <StatItem
                    item={items[3]}
                />
            </View>
        </View>
    );
}

function StatItem({
    item,
    showRightDivider = false,
}: {
    item: ChatRoomStatItem;
    showRightDivider?: boolean;
}) {
    const Icon = item.icon;

    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <Text className="text-2xl font-black text-text">
                {item.value}
            </Text>

            <Text
                numberOfLines={1}
                className="mt-1 text-[13px] font-bold text-text"
            >
                {item.label}
            </Text>

            {item.description && (
                <Text
                    numberOfLines={1}
                    className="mt-1 text-[11px] text-text-secondary"
                >
                    {item.description}
                </Text>
            )}
        </View>
    );
}
