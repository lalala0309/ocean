import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type MaintenanceHistoryStatus =
    | "COMPLETED"
    | "CANCELLED";

export type MaintenanceHistoryData = {
    id: string;

    title: string;

    scope: string;

    startedAt: string;

    duration: string;

    status:
    MaintenanceHistoryStatus;

    adminName: string;
};

type Props = {
    item:
    MaintenanceHistoryData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminMaintenanceHistoryItem({
    item,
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
            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {item.title}
                </Text>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    {item.scope}
                </Text>

                <Text className="mt-1.5 text-[10px] text-text-secondary">
                    {item.startedAt}
                    {" · "}
                    {item.duration}
                </Text>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    Thực hiện bởi{" "}
                    {item.adminName}
                </Text>
            </View>

            <View className="items-end gap-2">
                <Text
                    className={`text-[9px] font-medium ${item.status ===
                        "COMPLETED"
                        ? "text-success"
                        : "text-danger"
                        }`}
                >
                    {item.status ===
                        "COMPLETED"
                        ? "Hoàn tất"
                        : "Đã hủy"}
                </Text>

                <ChevronRight
                    size={16}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}
