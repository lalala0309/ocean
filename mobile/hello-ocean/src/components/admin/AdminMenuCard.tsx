import type {
    LucideIcon,
} from "lucide-react-native";
import {
    ChevronRight,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminMenuCardProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    badge?: number;
    onPress?: () => void;
};

export default function AdminMenuCard({
    title,
    description,
    icon: Icon,
    badge,
    onPress,
}: AdminMenuCardProps) {
    return (
        <Pressable
            onPress={onPress}
            className="mb-3 flex-row items-center rounded-3xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="mr-4 h-12 w-12 items-center justify-center rounded-2xl bg-sky">
                <Icon
                    size={23}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center">
                    <Text className="flex-1 text-base font-bold text-text">
                        {title}
                    </Text>

                    {!!badge && badge > 0 && (
                        <View className="mr-2 min-w-6 items-center rounded-full bg-danger px-2 py-0.5">
                            <Text className="text-xs font-bold text-white">
                                {badge}
                            </Text>
                        </View>
                    )}
                </View>

                <Text className="mt-1 text-sm leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>

            <ChevronRight
                size={20}
                color="#64748B"
            />
        </Pressable>
    );
}
