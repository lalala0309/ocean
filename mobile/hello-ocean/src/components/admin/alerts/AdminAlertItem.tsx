import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminAlertLevelBadge, {
    type AdminAlertLevel,
} from "./AdminAlertLevelBadge";

export type AdminAlertCategory =
    | "SYSTEM"
    | "SECURITY"
    | "BUSINESS";

export type AdminAlertStatus =
    | "OPEN"
    | "ACKNOWLEDGED"
    | "INVESTIGATING"
    | "RESOLVED";

export type AdminAlertItemData = {
    id: string;

    title: string;

    description: string;

    category:
    AdminAlertCategory;

    categoryLabel: string;

    level:
    AdminAlertLevel;

    status:
    AdminAlertStatus;

    time: string;
};

type Props = {
    item:
    AdminAlertItemData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminAlertItem({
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

                        <AdminAlertLevelBadge
                            level={
                                item.level
                            }
                        />
                    </View>

                    <Text className="mt-1.5 text-[11px] leading-5 text-text-secondary">
                        {
                            item.description
                        }
                    </Text>

                    <View className="mt-2 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                        <Text className="text-[10px] font-medium text-primary">
                            {
                                item.categoryLabel
                            }
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            •
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            {
                                item.time
                            }
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            •
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            {
                                formatStatus(
                                    item.status,
                                )
                            }
                        </Text>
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

function formatStatus(
    status:
        AdminAlertStatus,
) {
    if (
        status === "OPEN"
    ) {
        return "Đang mở";
    }

    if (
        status ===
        "ACKNOWLEDGED"
    ) {
        return "Đã xác nhận";
    }

    if (
        status ===
        "INVESTIGATING"
    ) {
        return "Đang điều tra";
    }

    return "Đã xử lý";
}
