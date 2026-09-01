import {
    Text,
    View,
} from "react-native";

export type ConfigHistoryStatus =
    | "CURRENT"
    | "SUPERSEDED"
    | "RESTORED";

type Props = {
    status: ConfigHistoryStatus;
};

export default function AdminConfigHistoryStatusBadge({
    status,
}: Props) {
    if (status === "CURRENT") {
        return (
            <View className="rounded-md bg-emerald-50 px-2 py-1">
                <Text className="text-[9px] font-medium text-success">
                    Hiện tại
                </Text>
            </View>
        );
    }

    if (status === "RESTORED") {
        return (
            <View className="rounded-md bg-sky px-2 py-1">
                <Text className="text-[9px] font-medium text-primary">
                    Đã khôi phục
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-md bg-slate-100 px-2 py-1">
            <Text className="text-[9px] font-medium text-text-secondary">
                Phiên bản cũ
            </Text>
        </View>
    );
}
