import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminConfigHistoryStatusBadge, {
    type ConfigHistoryStatus,
} from "./AdminConfigHistoryStatusBadge";

export type ConfigHistoryModule =
    | "BOOKING"
    | "PAYMENT"
    | "REFUND"
    | "PLATFORM_FEE"
    | "REPUTATION"
    | "SECURITY"
    | "CHAT";

export type ConfigHistoryData = {
    id: string;

    version: number;

    module:
    ConfigHistoryModule;

    moduleLabel: string;

    title: string;

    description: string;

    changedBy: string;

    changedAt: string;

    status:
    ConfigHistoryStatus;
};

type Props = {
    item: ConfigHistoryData;

    showDivider?: boolean;

    onPress: () => void;
};

export default function AdminConfigHistoryItem({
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
                        <View className="flex-1">
                            <Text className="text-sm font-medium text-text">
                                {item.title}
                            </Text>

                            <Text className="mt-1 text-[10px] text-primary">
                                {item.moduleLabel}
                                {" · "}
                                v{item.version}
                            </Text>
                        </View>

                        <AdminConfigHistoryStatusBadge
                            status={item.status}
                        />
                    </View>

                    <Text
                        numberOfLines={2}
                        className="mt-2 text-[10px] leading-4 text-text-secondary"
                    >
                        {item.description}
                    </Text>

                    <Text className="mt-2 text-[10px] text-text-secondary">
                        {item.changedBy}
                        {" · "}
                        {item.changedAt}
                    </Text>
                </View>

                <ChevronRight
                    size={17}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}
