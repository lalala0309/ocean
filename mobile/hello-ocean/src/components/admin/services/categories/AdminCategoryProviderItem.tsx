import {
    Building2,
    ChevronRight,
    Star,
    UserRound,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminCategoryProvider,
} from "../../../../types/admin/serviceCategory";

type Props = {
    provider: AdminCategoryProvider;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminCategoryProviderItem({
    provider,
    showDivider = true,
    onPress,
}: Props) {
    const isOrganization =
        provider.providerType ===
        "ORGANIZATION";

    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-2 px-3 py-3 active:bg-background ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-sky">
                {provider.avatarUrl ? (
                    <Image
                        source={{
                            uri:
                                provider.avatarUrl,
                        }}
                        className="h-full w-full"
                        resizeMode="cover"
                    />
                ) : isOrganization ? (
                    <Building2
                        size={20}
                        color="#2F416D"
                    />
                ) : (
                    <UserRound
                        size={20}
                        color="#2F416D"
                    />
                )}
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-sm font-semibold text-text"
                >
                    {
                        provider.providerName
                    }
                </Text>

                <Text className="mt-0.5 text-[10px] text-text-secondary">
                    {isOrganization
                        ? "Nhà cung cấp tổ chức"
                        : "Nhà cung cấp cá nhân"}
                </Text>

                {!!provider.ownerFullName &&
                    isOrganization && (
                        <Text
                            numberOfLines={1}
                            className="mt-0.5 text-[10px] text-text-secondary"
                        >
                            Chủ sở hữu:{" "}
                            {
                                provider.ownerFullName
                            }
                        </Text>
                    )}

                {!!provider.rating && (
                    <View className="mt-1 flex-row items-center gap-1">
                        <Star
                            size={11}
                            color="#F59E0B"
                            fill="#F59E0B"
                        />

                        <Text className="text-[10px] text-text-secondary">
                            {provider.rating.toFixed(
                                1,
                            )}
                        </Text>

                        {!!provider.serviceCount && (
                            <Text className="text-[10px] text-text-secondary">
                                ·{" "}
                                {
                                    provider.serviceCount
                                }{" "}
                                dịch vụ
                            </Text>
                        )}
                    </View>
                )}
            </View>

            <ChevronRight
                size={18}
                color="#94A3B8"
            />
        </Pressable>
    );
}
