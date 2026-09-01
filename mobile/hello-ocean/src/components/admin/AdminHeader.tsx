import {
    Search,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

type AdminHeaderProps = {
    title?: string;
    onPressSearch?: () => void;
};

export default function AdminHeader({
    title = "Ocean Admin",
    onPressSearch,
}: AdminHeaderProps) {
    return (
        <View className="bg-primary px-5 py-3">
            <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-2xl">
                    <Image
                        source={require("../../assets/images/logo.png")}
                        className="h-12 w-12"
                        resizeMode="contain"
                    />
                </View>

                <Text
                    numberOfLines={1}
                    className="flex-1 text-xl font-black text-white"
                >
                    {title}
                </Text>

                <Pressable
                    onPress={onPressSearch}
                    hitSlop={8}
                    className="h-11 w-11 items-center justify-center rounded-2xl bg-white/15 active:bg-white/25"
                >
                    <Search
                        size={22}
                        color="#FFFFFF"
                        strokeWidth={2.2}
                    />
                </Pressable>
            </View>
        </View>
    );
}
