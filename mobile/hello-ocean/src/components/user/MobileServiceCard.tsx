import {
    CalendarCheck,
    Heart,
    MapPin,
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

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600";

const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200";

type Props = {
    item: any;
    onPress?: () => void;
    onBookNow?: () => void;

    isFavorite?: boolean;

    onToggleFavorite?: (
        serviceId: number,
        liked: boolean,
    ) => void;
};

export default function MobileServiceCard({
    item,
    onPress,
    onBookNow,
    isFavorite = false,
    onToggleFavorite,
}: Props) {
    const serviceId =
        item?.serviceId ??
        item?.id;

    const provider =
        item?.provider ?? {};

    const [liked, setLiked] =
        useState(isFavorite);

    const [
        favoriteLoading,
        setFavoriteLoading,
    ] = useState(false);

    const isSuspended =
        item?.providerAccountStatus ===
            "SUSPENDED" ||
        item?.providerStatus ===
            "SUSPENDED" ||
        provider?.status ===
            "SUSPENDED" ||
        item?.isOpen === false ||
        provider?.isOpen === false;

    useEffect(() => {
        setLiked(isFavorite);
    }, [isFavorite]);

    useEffect(() => {
        if (
            !serviceId ||
            item?.mock
        ) {
            return;
        }

        let mounted = true;

        const loadFavorite =
            async () => {
                try {
                    const response =
                        await getFavoriteServices();

                    const favorites =
                        Array.isArray(
                            response,
                        )
                            ? response
                            : response?.data ??
                              response?.content ??
                              [];

                    const found =
                        favorites.some(
                            (
                                favorite:
                                    any,
                            ) => {
                                const id =
                                    favorite
                                        ?.serviceId ??
                                    favorite
                                        ?.id ??
                                    favorite
                                        ?.service
                                        ?.serviceId;

                                return (
                                    Number(id) ===
                                    Number(
                                        serviceId,
                                    )
                                );
                            },
                        );

                    if (mounted) {
                        setLiked(found);
                    }
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD FAVORITE ERROR:",
                        error,
                    );
                }
            };

        void loadFavorite();

        return () => {
            mounted = false;
        };
    }, [
        serviceId,
        item?.mock,
    ]);

    const handleFavorite =
        async () => {
            if (
                !serviceId ||
                favoriteLoading
            ) {
                return;
            }

            if (item?.mock) {
                setLiked(
                    (current) =>
                        !current,
                );

                return;
            }

            const previous =
                liked;

            setLiked(
                !previous,
            );

            setFavoriteLoading(
                true,
            );

            try {
                if (previous) {
                    await removeFavoriteService(
                        Number(
                            serviceId,
                        ),
                    );
                } else {
                    await addFavoriteService(
                        Number(
                            serviceId,
                        ),
                    );
                }

                onToggleFavorite?.(
                    Number(
                        serviceId,
                    ),
                    !previous,
                );
            } catch (
                error
            ) {
                setLiked(
                    previous,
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

    return (
        <Pressable
            onPress={onPress}
            className="mr-2.5 w-[168px] overflow-hidden rounded-xl border border-slate-200 bg-white active:opacity-90"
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
                    className="h-[84px] w-full bg-slate-100"
                    resizeMode="cover"
                />

                {/* DISCOUNT */}
                {item?.isDiscount && (
                    <View className="absolute right-0 top-0 rounded-bl-lg bg-red-500 px-1.5 py-0.5">
                        <Text className="text-[8px] font-bold text-white">
                            {item?.discountType ===
                            "FIXED"
                                ? `-${Number(
                                      item?.discountValue ??
                                          0,
                                  ).toLocaleString(
                                      "vi-VN",
                                  )}đ`
                                : `-${
                                      item?.discountPercent ??
                                      0
                                  }%`}
                        </Text>
                    </View>
                )}

                {/* CATEGORY */}
                {item?.badge && (
                    <View className="absolute bottom-1 left-1 rounded-md bg-[#2F416D]/90 px-1.5 py-0.5">
                        <Text className="text-[7px] font-medium text-white">
                            {item.badge}
                        </Text>
                    </View>
                )}

                {/* SUSPENDED */}
                {isSuspended && (
                    <View className="absolute inset-0 items-center justify-center bg-black/50">
                        <View className="rounded-md bg-white px-2 py-0.5">
                            <Text className="text-[8px] font-semibold text-red-600">
                                Tạm ngừng
                            </Text>
                        </View>
                    </View>
                )}
            </View>

            {/* CONTENT */}
            <View className="p-2">
                {/* PROVIDER */}
                <View className="flex-row items-center">
                    <Image
                        source={{
                            uri:
                                provider?.avatar ||
                                provider?.avatarUrl ||
                                DEFAULT_AVATAR,
                        }}
                        className="h-5 w-5 rounded-full bg-slate-100"
                    />

                    <Text
                        numberOfLines={1}
                        className="ml-1.5 flex-1 text-[8px] font-medium text-[#587C8D]"
                    >
                        {provider?.name ||
                            provider?.shopName ||
                            item?.providerName ||
                            "Nhà cung cấp"}
                    </Text>
                </View>

                {/* TITLE */}
                <Text
                    numberOfLines={2}
                    className="mt-1 min-h-[28px] text-[10px] font-semibold leading-[14px] text-[#172033]"
                >
                    {item?.title ||
                        item?.name ||
                        "Dịch vụ"}
                </Text>

                {/* LOCATION */}
                <View className="mt-0.5 flex-row items-center">
                    <MapPin
                        size={9}
                        color="#587C8D"
                    />

                    <Text
                        numberOfLines={1}
                        className="ml-1 flex-1 text-[8px] text-slate-500"
                    >
                        {item?.location ||
                            "Chưa cập nhật khu vực"}
                    </Text>
                </View>

                {/* PRICE */}
                <View className="mt-1">
                    {item?.isDiscount &&
                        item?.oldPrice && (
                            <Text className="text-[7px] leading-[9px] text-slate-400 line-through">
                                {item.oldPrice}
                            </Text>
                        )}

                    <Text
                        className={`text-[11px] font-bold leading-[14px] ${
                            item?.isDiscount
                                ? "text-red-500"
                                : "text-[#587C8D]"
                        }`}
                    >
                        {item?.price ||
                            "Liên hệ"}
                    </Text>
                </View>

                {/* RATING */}
                <View className="mt-1 flex-row items-center">
                    <Star
                        size={9}
                        color="#F59E0B"
                        fill="#F59E0B"
                    />

                    <Text className="ml-1 text-[8px] font-medium text-slate-700">
                        {Number(
                            item?.rating ??
                                0,
                        ).toFixed(1)}
                    </Text>

                    <Text className="ml-1 text-[7px] text-slate-400">
                        (
                        {item?.reviewCount ??
                            0}
                        )
                    </Text>

                    <Text className="mx-1 text-[7px] text-slate-300">
                        •
                    </Text>

                    <Text className="text-[7px] text-slate-500">
                        {item?.bookingCount ??
                            0}{" "}
                        đặt
                    </Text>
                </View>

                {/* ACTIONS */}
                <View className="mt-1.5 flex-row items-center border-t border-slate-100 pt-1.5">
                    <Pressable
                        onPress={(
                            event,
                        ) => {
                            event.stopPropagation();

                            void handleFavorite();
                        }}
                        className="mr-1.5 h-7 w-7 items-center justify-center rounded-lg bg-slate-50"
                    >
                        {favoriteLoading ? (
                            <ActivityIndicator
                                size="small"
                            />
                        ) : (
                            <Heart
                                size={13}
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
                            isSuspended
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
                        className={`h-7 flex-1 flex-row items-center justify-center rounded-lg ${
                            isSuspended
                                ? "bg-slate-300"
                                : "bg-[#587C8D]"
                        }`}
                    >
                        <CalendarCheck
                            size={10}
                            color="#FFFFFF"
                        />

                        <Text className="ml-1 text-[8px] font-medium text-white">
                            {isSuspended
                                ? "Tạm ngừng"
                                : "Đặt ngay"}
                        </Text>
                    </Pressable>
                </View>
            </View>
        </Pressable>
    );
}