import {
    ChevronRight,
    Medal,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    rank: number;

    title: string;

    description: string;

    value: string;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminBusinessRankingItem({
    rank,
    title,
    description,
    value,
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
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                {rank <= 3 ? (
                    <Medal
                        size={18}
                        color="#2F416D"
                    />
                ) : (
                    <Text className="text-sm font-black text-primary">
                        {rank}
                    </Text>
                )}
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-text"
                >
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-xs text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            <View className="items-end">
                <Text className="text-sm font-black text-primary">
                    {value}
                </Text>

                {onPress && (
                    <ChevronRight
                        size={17}
                        color="#64748B"
                        className="mt-1"
                    />
                )}
            </View>
        </Pressable>
    );
}
