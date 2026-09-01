import {
    Camera,
    CircleUserRound,
} from "lucide-react-native";

import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

type Props = {
    avatarUrl?: string | null;

    onPress: () => void;

    disabled?: boolean;
};

export default function AdminProfileAvatarPicker({
    avatarUrl,
    onPress,
    disabled = false,
}: Props) {
    return (
        <View className="items-center">
            <Pressable
                disabled={disabled}
                onPress={onPress}
                className="relative active:opacity-70"
            >
                {avatarUrl ? (
                    <Image
                        source={{
                            uri: avatarUrl,
                        }}
                        className="h-24 w-24 rounded-2xl bg-sky"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="h-24 w-24 items-center justify-center rounded-2xl bg-sky">
                        <CircleUserRound
                            size={42}
                            color="#2F416D"
                        />
                    </View>
                )}

                <View className="absolute -bottom-2 -right-2 h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-primary">
                    <Camera
                        size={16}
                        color="#FFFFFF"
                    />
                </View>
            </Pressable>

            <Text className="mt-4 text-xs font-medium text-primary">
                Thay đổi ảnh đại diện
            </Text>

            <Text className="mt-1 text-[10px] text-text-secondary">
                Chọn ảnh từ thư viện thiết bị
            </Text>
        </View>
    );
}
