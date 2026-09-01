import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    title: string;

    description: string;

    summary?: string;

    showDivider?: boolean;

    onPress: () => void;
};

export default function AdminAiModerationConfigItem({
    title,
    description,
    summary,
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
                    {title}
                </Text>

                <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                    {description}
                </Text>

                {summary ? (
                    <Text className="mt-2 text-[10px] font-medium text-primary">
                        {summary}
                    </Text>
                ) : null}
            </View>

            <ChevronRight
                size={17}
                color="#64748B"
            />
        </Pressable>
    );
}
