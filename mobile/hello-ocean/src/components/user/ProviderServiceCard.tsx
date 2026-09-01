import {
    CalendarCheck,
    Heart,
    Star,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600";

type Props = {
    item: any;

    isFavorite?: boolean;

    onPress?: () => void;

    onBookNow?: () => void;

    onToggleFavorite?: (
        serviceId: number,
        liked: boolean,
    ) => Promise<void> | void;
};

export default function ProviderServiceCard({
    item,
    isFavorite = false,
    onPress,
    onBookNow,
    onToggleFavorite,
}: Props) {
    const serviceId =
        item?.serviceId ??
        item?.id;

    const [
        liked,
        setLiked,
    ] = useState(
        isFavorite,
    );

    const [
        favoriteLoading,
        setFavoriteLoading,
    ] = useState(false);

    const isSuspended =
        item?.providerAccountStatus ===
            "SUSPENDED" ||
        item?.providerStatus ===
            "SUSPENDED" ||
        item?.isOpen === false;

    useEffect(() => {
        setLiked(
            isFavorite,
        );
    }, [isFavorite]);

    const handleFavorite =
        async () => {
            if (
                !serviceId ||
                item?.isMock ||
                favoriteLoading
            ) {
                return;
            }

            const previousLiked =
                liked;

            setLiked(
                !previousLiked,
            );

            setFavoriteLoading(
                true,
            );

            try {
                await onToggleFavorite?.(
                    Number(serviceId),
                    !previousLiked,
                );
            } catch (
                error
            ) {
                setLiked(
                    previousLiked,
                );

                console.log(
                    "FAVORITE ERROR:",
                    error,
                );
            } finally {
                setFavoriteLoading(
                    false,
                );
            }
        };

    const formatDiscount =
        () => {
            if (
                item?.discountType ===
                "PERCENT"
            ) {
                return `-${
                    item?.discountPercent ??
                    0
                }%`;
            }

            return `-${Number(
                item?.discountValue ??
                    0,
            ).toLocaleString(
                "vi-VN",
            )}đ`;
        };

    return (
        <Pressable
            onPress={
                item?.isMock
                    ? undefined
                    : onPress
            }
            className="mb-3 w-[48.5%] overflow-hidden rounded-xl border border-slate-200 bg-white active:opacity-90"
        >
            {/* IMAGE */}
            <View className="relative">
                <Image
                    source={{
                        uri:
                            item?.image ||
                            item?.imageUrl ||
                            DEFAULT_IMAGE,
                    }}
                    className="h-[110px] w-full bg-slate-100"
                    resizeMode="cover"
                />

                {/* DISCOUNT */}
                {item?.isDiscount && (
                    <View className="absolute right-0 top-0 rounded-bl-xl bg-red-500 px-2 py-1">
                        <Text className="text-[9px] font-black text-white">
                            {
                                formatDiscount()
                            }
                        </Text>
                    </View>
                )}

                {/* CATEGORY */}
                {(item?.categoryName ||
                    item?.badge) && (
                    <View className="absolute bottom-2 left-2 max-w-[90%] rounded-md bg-white/90 px-2 py-1">
                        <Text
                            numberOfLines={1}
                            className="text-[8px] font-black text-[#2F416D]"
                        >
                            {item?.categoryName ||
                                item?.badge}
                        </Text>
                    </View>
                )}

                {/* SUSPENDED */}
                {isSuspended && (
                    <View className="absolute inset-0 items-center justify-center bg-black/45">
                        <View className="rounded-md bg-white/95 px-2 py-1">
                            <Text className="text-[8px] font-black text-red-600">
                                Tạm ngừng hoạt động
                            </Text>
                        </View>
                    </View>
                )}
            </View>

            {/* CONTENT */}
            <View className="min-h-[150px] justify-between p-3">
                <View>
                    {/* TITLE */}
                    <Text
                        numberOfLines={2}
                        className="min-h-[34px] text-[11px] font-black leading-4 text-[#172033]"
                    >
                        {item?.title ||
                            item?.name ||
                            "Dịch vụ"}
                    </Text>

                    {/* PRICE */}
                    <View className="mt-2">
                        <Text
                            numberOfLines={1}
                            className={`text-[12px] font-black ${
                                item?.isDiscount
                                    ? "text-red-500"
                                    : "text-[#587C8D]"
                            }`}
                        >
                            {item?.price ||
                                "Liên hệ"}
                        </Text>

                        {item?.isDiscount &&
                            item?.oldPrice && (
                                <Text className="mt-0.5 text-[8px] text-slate-400 line-through">
                                    {
                                        item.oldPrice
                                    }
                                </Text>
                            )}
                    </View>
                </View>

                <View>
                    {/* RATING */}
                    <View className="mt-2 flex-row items-center">
                        <Star
                            size={10}
                            color="#F59E0B"
                            fill="#F59E0B"
                        />

                        <Text className="ml-1 text-[8px] font-bold text-amber-600">
                            {Number(
                                item?.rating ??
                                    0,
                            ).toFixed(1)}
                        </Text>

                        <Text className="ml-1 text-[7px] text-slate-400">
                            (
                            {item?.reviewCount ??
                                item?.ratingCount ??
                                0}
                            )
                        </Text>

                        <Text className="mx-1 text-[7px] text-slate-300">
                            •
                        </Text>

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-[7px] text-slate-500"
                        >
                            Đã đặt{" "}
                            {item?.bookingCount ??
                                0}
                        </Text>
                    </View>

                    {/* ACTION */}
                    <View className="mt-2 flex-row items-center border-t border-slate-100 pt-2">
                        <Pressable
                            disabled={
                                item?.isMock ||
                                favoriteLoading
                            }
                            onPress={(
                                event,
                            ) => {
                                event.stopPropagation();

                                void handleFavorite();
                            }}
                            className="mr-1.5 h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white"
                        >
                            {favoriteLoading ? (
                                <ActivityIndicator
                                    size="small"
                                />
                            ) : (
                                <Heart
                                    size={14}
                                    color={
                                        liked
                                            ? "#EF4444"
                                            : "#64748B"
                                    }
                                    fill={
                                        liked
                                            ? "#EF4444"
                                            : "transparent"
                                    }
                                />
                            )}
                        </Pressable>

                        <Pressable
                            disabled={
                                isSuspended ||
                                item?.isMock
                            }
                            onPress={(
                                event,
                            ) => {
                                event.stopPropagation();

                                if (
                                    !isSuspended
                                ) {
                                    onBookNow?.();
                                }
                            }}
                            className={`h-8 flex-1 flex-row items-center justify-center rounded-lg ${
                                isSuspended ||
                                item?.isMock
                                    ? "bg-slate-300"
                                    : "bg-[#587C8D]"
                            }`}
                        >
                            <CalendarCheck
                                size={11}
                                color="#FFFFFF"
                            />

                            <Text className="ml-1 text-[8px] font-bold text-white">
                                {isSuspended
                                    ? "Tạm ngừng"
                                    : "Đặt ngay"}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Pressable>
    );
}