import {
    ArrowLeft,
    Building2,
    CalendarCheck2,
    Star,
    UsersRound,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminProviderDetail,
} from "../../../../types/admin/providerDetail";

type ProviderStoreHeaderProps = {
    provider: AdminProviderDetail;
    onBack: () => void;
};

export default function ProviderStoreHeader({
    provider,
    onBack,
}: ProviderStoreHeaderProps) {
    const isOrganization =
        provider.providerType ===
        "ORGANIZATION";

    return (
        <View className="bg-white pb-3">
            {/* Ảnh bìa */}
            <View className="relative">
                <Image
                    source={{
                        uri: provider.coverImageUrl,
                    }}
                    className="h-52 w-full bg-background"
                    resizeMode="cover"
                />

                <View className="absolute inset-0 bg-black/10" />

                <Pressable
                    onPress={onBack}
                    hitSlop={10}
                    className="absolute left-4 top-4 h-11 w-11 items-center justify-center rounded-full bg-black/40 active:bg-black/55"
                >
                    <ArrowLeft
                        size={24}
                        color="#FFFFFF"
                        strokeWidth={2.4}
                    />
                </Pressable>
            </View>

            {/* Hồ sơ */}
            <View className="-mt-9 px-4 ">
                <View className="flex-row items-end gap-3">
                    <View className="h-[104px] w-[104px] items-center justify-center overflow-hidden rounded-full border-4 border-white bg-sky">
                        {provider.avatarUrl ? (
                            <Image
                                source={{
                                    uri: provider.avatarUrl,
                                }}
                                className="h-full w-full"
                                resizeMode="cover"
                            />
                        ) : (
                            <Building2
                                size={38}
                                color="#2F416D"
                            />
                        )}
                    </View>

                    <View className="mb-1 flex-1 pb-1">
                        <Text
                            numberOfLines={2}
                            className="text-[22px] font-black leading-7 text-text"
                        >
                            {
                                provider.providerName
                            }
                        </Text>

                        <Text className="mt-1 text-[13px] font-semibold text-text-secondary">
                            {isOrganization
                                ? "Nhà cung cấp tổ chức"
                                : "Nhà cung cấp cá nhân"}
                        </Text>
                    </View>
                </View>

                {/* Thống kê */}
                <View className="mt-3 flex-row flex-wrap items-center gap-x-4 gap-y-2">
                    <View className="flex-row items-center gap-1">
                        <Star
                            size={15}
                            color="#F59E0B"
                            fill="#F59E0B"
                        />

                        <Text className="text-sm font-black text-text">
                            {provider.rating.toFixed(
                                1,
                            )}
                        </Text>

                        <Text className="text-xs text-text-secondary">
                            (
                            {
                                provider.reviewCount
                            }{" "}
                            đánh giá)
                        </Text>
                    </View>

                    <View className="flex-row items-center gap-1.5">
                        <CalendarCheck2
                            size={15}
                            color="#64748B"
                        />

                        <Text className="text-xs font-semibold text-text-secondary">
                            {
                                provider.bookingCount
                            }{" "}
                            lượt đặt
                        </Text>
                    </View>

                    {isOrganization && (
                        <View className="flex-row items-center gap-1.5">
                            <UsersRound
                                size={15}
                                color="#64748B"
                            />

                            <Text className="text-xs font-semibold text-text-secondary">
                                {
                                    provider.staffCount
                                }{" "}
                                nhân viên
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}
