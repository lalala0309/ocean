import {
    ArrowUpRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    title: string;

    description: string;

    onPress: () => void;
};

export default function AdminAlertRelatedAction({
    title,
    description,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center gap-3 rounded-2xl border border-border bg-white px-4 py-4 active:bg-cream"
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                    {
                        description
                    }
                </Text>
            </View>

            <ArrowUpRight
                size={17}
                color="#64748B"
            />
        </Pressable>
    );
}
