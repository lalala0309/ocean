import {
    ChevronRight,
    Mail
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    ProviderOwner,
} from "../../../../types/admin/providerDetail";
import AdminAvatar from "../../common/AdminAvatar";

type ProviderOwnerNavigationProps = {
    owner: ProviderOwner;
    onPress: () => void;
};

export default function ProviderOwnerNavigation({
    owner,
    onPress,
}: ProviderOwnerNavigationProps) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center gap-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <AdminAvatar
                name={owner.fullName}
                imageUrl={owner.avatarUrl}
                size="md"
            />

            <View className="flex-1">
                <Text className="text-xs font-semibold text-text-secondary">
                    Chủ sở hữu
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-base font-black text-text"
                >
                    {owner.fullName}
                </Text>

                <View className="mt-2 flex-row items-center gap-1.5">
                    <Mail
                        size={13}
                        color="#64748B"
                    />

                    <Text
                        numberOfLines={1}
                        className="flex-1 text-xs text-text-secondary"
                    >
                        {owner.email}
                    </Text>
                </View>
            </View>

            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <ChevronRight
                    size={20}
                    color="#2F416D"
                />
            </View>
        </Pressable>
    );
}
