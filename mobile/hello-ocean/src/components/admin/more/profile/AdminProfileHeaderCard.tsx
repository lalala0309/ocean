import {
    CircleUserRound,
} from "lucide-react-native";

import {
    Image,
    Text,
    View,
} from "react-native";

type Props = {
    fullName: string;
    avatarUrl?: string | null;
    roleLabel?: string;
};

export default function AdminProfileHeaderCard({
    fullName,
    avatarUrl,
    roleLabel = "Quản trị viên",
}: Props) {
    return (
        <View className="rounded-2xl border border-border bg-white px-4 py-6">
            <View className="items-center">
                {avatarUrl ? (
                    <Image
                        source={{
                            uri: avatarUrl,
                        }}
                        className="h-24 w-24 rounded-full bg-sky"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="h-24 w-24 items-center justify-center rounded-full bg-sky">
                        <CircleUserRound
                            size={46}
                            color="#2F416D"
                        />
                    </View>
                )}

                <Text
                    numberOfLines={1}
                    className="mt-4 text-lg font-semibold text-text"
                >
                    {fullName}
                </Text>

                <View className="mt-2 rounded-lg bg-sky px-3 py-1.5">
                    <Text className="text-[10px] font-medium text-primary">
                        {roleLabel}
                    </Text>
                </View>
            </View>
        </View>
    );
}
