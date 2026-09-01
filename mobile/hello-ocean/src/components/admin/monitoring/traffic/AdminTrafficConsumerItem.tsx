import {
    Text,
    View,
} from "react-native";

type Props = {
    rank: number;

    title: string;

    subtitle?: string;

    requests: string;

    percentage: string;
};

export default function AdminTrafficConsumerItem({
    rank,
    title,
    subtitle,
    requests,
    percentage,
}: Props) {
    return (
        <View className="flex-row items-center gap-3 border-b border-border px-4 py-3.5">
            <Text className="w-6 text-xs font-bold text-text-secondary">
                #{rank}
            </Text>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-xs font-semibold text-text"
                >
                    {title}
                </Text>

                {subtitle && (
                    <Text
                        numberOfLines={1}
                        className="mt-1 text-[10px] text-text-secondary"
                    >
                        {
                            subtitle
                        }
                    </Text>
                )}
            </View>

            <View className="items-end">
                <Text className="text-xs font-semibold text-text">
                    {requests}
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {
                        percentage
                    }
                </Text>
            </View>
        </View>
    );
}
