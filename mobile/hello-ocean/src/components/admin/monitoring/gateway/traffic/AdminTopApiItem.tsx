import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    rank: number;
    method: string;
    path: string;
    requests: string;
    percent: string;
    showDivider?: boolean;
    onPress?: () => void;
};

export default function AdminTopApiItem({
    rank,
    method,
    path,
    requests,
    percent,
    showDivider = true,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-7 w-7 items-center justify-center rounded-md bg-background">
                <Text className="text-[11px] font-semibold text-text-secondary">
                    {rank}
                </Text>
            </View>

            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <Text className="text-[10px] font-bold text-[#587C8D]">
                        {method}
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="flex-1 text-xs font-medium text-text"
                    >
                        {path}
                    </Text>
                </View>

                <Text className="mt-1 text-[10px] text-text-secondary">
                    {requests} request
                    · {percent}
                </Text>
            </View>

            <ChevronRight
                size={15}
                color="#94A3B8"
            />
        </Pressable>
    );
}
