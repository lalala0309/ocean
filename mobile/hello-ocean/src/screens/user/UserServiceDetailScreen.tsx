import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock,
    CornerDownRight,
    CreditCard,
    FileText,
    Heart,
    ListOrdered,
    MapPin,
    MessageCircle,
    ShieldCheck,
    Star,
    Store,
    ThumbsUp,
    User,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getPackagesByService,
    getServiceById,
} from "../../api/ServiceApi";

import {
    getPublicProviderProfile,
} from "../../api/ProviderApi";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";

import {
    recordServiceView,
} from "../../api/RecommendationApi";

import {
    getReviewsByServiceId,
    markReviewHelpful,
    unmarkReviewHelpful,
} from "../../api/ReviewApi";

import {
    getAddressByCommuneCode,
} from "../../api/AreaApi";

import {
    createStoreCustomerRoom,
} from "../../api/ChatApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import SimilarServices from "../../components/user/SimilarServices";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserServiceDetail"
    >;

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=800";

const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300";

// =====================================================
// HELPERS
// =====================================================

const resolveUrl = (
    url?: string | null,
) => {
    if (!url) {
        return null;
    }

    if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("file:")
    ) {
        return url;
    }

    return `${API_URL}${url}`;
};

const formatCount = (
    value: any,
) => {
    const count =
        Number(
            value ?? 0,
        );

    if (
        count >=
        1_000_000
    ) {
        const result =
            count /
            1_000_000;

        return `${result.toFixed(
            Number.isInteger(
                result,
            )
                ? 0
                : 1,
        )}tr`;
    }

    if (
        count >= 1000
    ) {
        const result =
            count /
            1000;

        return `${result.toFixed(
            Number.isInteger(
                result,
            )
                ? 0
                : 1,
        )}k`;
    }

    return count.toLocaleString(
        "vi-VN",
    );
};

const formatReviewDate = (
    date?: string,
) => {
    if (!date) {
        return "";
    }

    return new Date(
        date,
    ).toLocaleDateString(
        "vi-VN",
    );
};

const getDiscountEndAt = (
    pkg: any,
) => {
    const rawValue =
        pkg?.discountEndAt ??
        pkg?.discountEndsAt ??
        pkg?.discountEndDate ??
        pkg?.discountEndTime ??
        pkg?.promotionEndAt ??
        pkg?.endAt ??
        null;

    if (!rawValue) {
        return null;
    }

    const date =
        new Date(
            rawValue,
        );

    return Number.isNaN(
        date.getTime(),
    )
        ? null
        : date;
};

const formatRemainingTime = (
    endAt: Date | null,
    current: Date,
) => {
    if (!endAt) {
        return null;
    }

    const diff =
        endAt.getTime() -
        current.getTime();

    if (diff <= 0) {
        return "Đã kết thúc";
    }

    const total =
        Math.floor(
            diff / 1000,
        );

    const days =
        Math.floor(
            total / 86400,
        );

    const hours =
        Math.floor(
            (total % 86400) /
                3600,
        );

    const minutes =
        Math.floor(
            (total % 3600) /
                60,
        );

    const seconds =
        total % 60;

    const time =
        `${String(
            hours,
        ).padStart(
            2,
            "0",
        )}:${String(
            minutes,
        ).padStart(
            2,
            "0",
        )}:${String(
            seconds,
        ).padStart(
            2,
            "0",
        )}`;

    return days > 0
        ? `${days} ngày ${time}`
        : time;
};

// =====================================================
// SCREEN
// =====================================================

export default function UserServiceDetailScreen({
    navigation,
    route,
}: Props) {
    const {
        serviceId,
    } = route.params;

    const {
        user,
    } = useAuth();

    const [
        serviceDetail,
        setServiceDetail,
    ] = useState<any>(
        null,
    );

    const [
        provider,
        setProvider,
    ] = useState<any>(
        null,
    );

    const [
        packages,
        setPackages,
    ] = useState<any[]>(
        [],
    );

    const [
        selectedOpt,
        setSelectedOpt,
    ] = useState<
        number | null
    >(null);

    const [
        activeImg,
        setActiveImg,
    ] = useState(
        DEFAULT_IMAGE,
    );

    const [
        location,
        setLocation,
    ] = useState(
        "Đang cập nhật khu vực",
    );

    const [
        note,
        setNote,
    ] = useState("");

    const [
        liked,
        setLiked,
    ] = useState(false);

    const [
        favoriteLoading,
        setFavoriteLoading,
    ] = useState(false);

    const [
        reviews,
        setReviews,
    ] = useState<any[]>(
        [],
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        chatLoading,
        setChatLoading,
    ] = useState(false);

    const [
        currentTime,
        setCurrentTime,
    ] = useState(
        new Date(),
    );

    const [
        previewImage,
        setPreviewImage,
    ] = useState<
        string | null
    >(null);

    const [
        activeFilter,
        setActiveFilter,
    ] = useState("all");

    const [
        currentPage,
        setCurrentPage,
    ] = useState(1);

    // =====================================================
    // TIMER
    // =====================================================

    useEffect(() => {
        const timer =
            setInterval(
                () => {
                    setCurrentTime(
                        new Date(),
                    );
                },
                1000,
            );

        return () =>
            clearInterval(
                timer,
            );
    }, []);

    // =====================================================
    // LOAD SERVICE
    // =====================================================

    useEffect(() => {
        const load =
            async () => {
                try {
                    setLoading(
                        true,
                    );

                    const data =
                        await getServiceById(
                            serviceId,
                        );

                    setServiceDetail(
                        data,
                    );

                    const mainImage =
                        resolveUrl(
                            data?.imageUrl,
                        );

                    if (mainImage) {
                        setActiveImg(
                            mainImage,
                        );
                    }

                    // RECORD VIEW
                    if (
                        user?.authId
                    ) {
                        try {
                            await recordServiceView(
                                user.authId,
                                serviceId,
                            );
                        } catch (
                            error
                        ) {
                            console.log(
                                "VIEW ERROR:",
                                error,
                            );
                        }
                    }

                    // PROVIDER
                    if (
                        data?.providerId
                    ) {
                        try {
                            const providerData =
                                await getPublicProviderProfile(
                                    data.providerId,
                                );

                            setProvider(
                                providerData,
                            );

                            if (
                                providerData?.communeCode
                            ) {
                                try {
                                    const address =
                                        await getAddressByCommuneCode(
                                            providerData.communeCode,
                                        );

                                    const value =
                                        [
                                            address
                                                ?.commune
                                                ?.name,

                                            address
                                                ?.province
                                                ?.name,
                                        ]
                                            .filter(
                                                Boolean,
                                            )
                                            .join(
                                                ", ",
                                            );

                                    setLocation(
                                        value ||
                                            "Đang cập nhật khu vực",
                                    );
                                } catch (
                                    error
                                ) {
                                    console.log(
                                        "LOAD LOCATION ERROR:",
                                        error,
                                    );

                                    setLocation(
                                        "Đang cập nhật khu vực",
                                    );
                                }
                            }
                        } catch (
                            error
                        ) {
                            console.log(
                                "LOAD PROVIDER ERROR:",
                                error,
                            );
                        }
                    }

                    // PACKAGES
                    try {
                        const packageData =
                            await getPackagesByService(
                                serviceId,
                            );

                        const packageList =
                            Array.isArray(
                                packageData,
                            )
                                ? packageData
                                : [];

                        setPackages(
                            packageList,
                        );

                        if (
                            packageList.length >
                            0
                        ) {
                            setSelectedOpt(
                                Number(
                                    packageList[0]
                                        .packageId,
                                ),
                            );
                        }
                    } catch (
                        error
                    ) {
                        console.log(
                            "LOAD PACKAGE ERROR:",
                            error,
                        );

                        setPackages(
                            [],
                        );
                    }
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD DETAIL ERROR:",
                        error,
                    );

                    Alert.alert(
                        "Lỗi",
                        "Không thể tải thông tin dịch vụ.",
                    );
                } finally {
                    setLoading(
                        false,
                    );
                }
            };

        void load();
    }, [
        serviceId,
        user?.authId,
    ]);

    // =====================================================
    // FAVORITE STATUS
    // =====================================================

    useEffect(() => {
        const loadFavorite =
            async () => {
                try {
                    const data =
                        await getFavoriteServices();

                    setLiked(
                        Array.isArray(
                            data,
                        ) &&
                            data.some(
                                (
                                    item:
                                        any,
                                ) =>
                                    Number(
                                        item.serviceId,
                                    ) ===
                                    Number(
                                        serviceId,
                                    ),
                            ),
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "FAVORITE STATUS ERROR:",
                        error,
                    );
                }
            };

        void loadFavorite();
    }, [
        serviceId,
    ]);

    // =====================================================
    // REVIEWS
    // =====================================================

    useEffect(() => {
        const loadReviews =
            async () => {
                try {
                    const data =
                        await getReviewsByServiceId(
                            serviceId,
                            user?.authId,
                        );

                    setReviews(
                        Array.isArray(
                            data,
                        )
                            ? data
                            : [],
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "REVIEWS ERROR:",
                        error,
                    );

                    setReviews(
                        [],
                    );
                }
            };

        void loadReviews();
    }, [
        serviceId,
        user?.authId,
    ]);

    // =====================================================
    // SELECTED PACKAGE
    // =====================================================

    const selectedPackage =
        packages.find(
            (
                pkg,
            ) =>
                Number(
                    pkg.packageId,
                ) ===
                Number(
                    selectedOpt,
                ),
        );

    const discountEndAt =
        getDiscountEndAt(
            selectedPackage,
        );

    const discountRemaining =
        formatRemainingTime(
            discountEndAt,
            currentTime,
        );

    const expired =
        !!discountEndAt &&
        discountEndAt.getTime() <=
            currentTime.getTime();

    const originalPrice =
        Number(
            selectedPackage?.originalPrice ??
                selectedPackage?.basePrice ??
                0,
        );

    const discountedPrice =
        Number(
            selectedPackage?.discountedPrice ??
                selectedPackage?.basePrice ??
                0,
        );

    const hasDiscount =
        Boolean(
            selectedPackage?.hasDiscount,
        ) &&
        originalPrice >
            discountedPrice &&
        !expired;

    const ratingAvg =
        Number(
            serviceDetail?.ratingAvg ??
                0,
        );

    const ratingCount =
        Number(
            serviceDetail?.ratingCount ??
                0,
        );

    const bookingCount =
        Number(
            serviceDetail?.bookingCount ??
                0,
        );

    // =====================================================
    // REVIEW FILTER
    // =====================================================

    const filteredReviews =
        useMemo(() => {
            return reviews.filter(
                (
                    review,
                ) => {
                    const rating =
                        Number(
                            review.rating ??
                                0,
                        );

                    if (
                        activeFilter.endsWith(
                            "star",
                        )
                    ) {
                        return (
                            rating ===
                            Number(
                                activeFilter.replace(
                                    "star",
                                    "",
                                ),
                            )
                        );
                    }

                    if (
                        activeFilter ===
                        "hasImage"
                    ) {
                        return (
                            Array.isArray(
                                review.imageUrls,
                            ) &&
                            review
                                .imageUrls
                                .length >
                                0
                        );
                    }

                    if (
                        activeFilter ===
                        "hasContent"
                    ) {
                        return Boolean(
                            review.comment?.trim(),
                        );
                    }

                    return true;
                },
            );
        }, [
            reviews,
            activeFilter,
        ]);

    const reviewsPerPage =
        3;

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredReviews.length /
                    reviewsPerPage,
            ),
        );

    const currentReviews =
        filteredReviews.slice(
            (currentPage - 1) *
                reviewsPerPage,

            currentPage *
                reviewsPerPage,
        );

    // =====================================================
    // FAVORITE
    // =====================================================

    const handleToggleFavorite =
        async () => {
            if (
                favoriteLoading
            ) {
                return;
            }

            try {
                setFavoriteLoading(
                    true,
                );

                if (liked) {
                    await removeFavoriteService(
                        serviceId,
                    );

                    setLiked(
                        false,
                    );
                } else {
                    await addFavoriteService(
                        serviceId,
                    );

                    setLiked(
                        true,
                    );
                }
            } catch (
                error
            ) {
                console.log(
                    "TOGGLE FAVORITE ERROR:",
                    error,
                );

                Alert.alert(
                    "Thông báo",
                    "Không thể cập nhật yêu thích.",
                );
            } finally {
                setFavoriteLoading(
                    false,
                );
            }
        };

    // =====================================================
    // HELPFUL REVIEW
    // =====================================================

    const handleHelpful =
        async (
            review: any,
        ) => {
            if (
                !user?.authId
            ) {
                Alert.alert(
                    "Thông báo",
                    "Bạn cần đăng nhập để đánh dấu đánh giá hữu ích.",
                );

                return;
            }

            try {
                const updated =
                    review.helpfulByCurrentUser
                        ? await unmarkReviewHelpful(
                              review.reviewId,
                              user.authId,
                          )
                        : await markReviewHelpful(
                              review.reviewId,
                              user.authId,
                          );

                setReviews(
                    (
                        current,
                    ) =>
                        current.map(
                            (
                                item,
                            ) =>
                                item.reviewId ===
                                updated.reviewId
                                    ? updated
                                    : item,
                        ),
                );
            } catch (
                error
            ) {
                console.log(
                    "HELPFUL ERROR:",
                    error,
                );
            }
        };

    // =====================================================
    // CHAT NOW
    // =====================================================

    const handleChatNow =
        async () => {
            if (
                chatLoading
            ) {
                return;
            }

            if (
                !user?.authId
            ) {
                Alert.alert(
                    "Thông báo",
                    "Bạn cần đăng nhập để nhắn tin.",
                );

                return;
            }

            const providerProfileId =
                Number(
                    provider?.profileId ??
                        serviceDetail?.providerId,
                );

            if (
                !providerProfileId ||
                !Number.isFinite(
                    providerProfileId,
                )
            ) {
                Alert.alert(
                    "Thông báo",
                    "Không tìm thấy nhà cung cấp.",
                );

                return;
            }

            try {
                setChatLoading(
                    true,
                );

                const response =
                    await createStoreCustomerRoom(
                        {
                            providerId:
                                providerProfileId,

                            customerId:
                                Number(
                                    user.authId,
                                ),
                        },
                    );

                const room =
                    response.data;

                const roomId =
                    Number(
                        room?.roomId ??
                            room?.id,
                    );

                if (
                    !roomId ||
                    !Number.isFinite(
                        roomId,
                    )
                ) {
                    console.log(
                        "CREATE CHAT RESPONSE:",
                        room,
                    );

                    Alert.alert(
                        "Thông báo",
                        "Backend không trả về roomId.",
                    );

                    return;
                }

                /*
                 * Mở tab Tin nhắn
                 * và truyền room vừa tạo.
                 */
                navigation.navigate(
                    "UserTabs",
                    {
                        screen:
                            "UserMessages",

                        params: {
                            openedRoomId:
                                roomId,
                        },
                    },
                );
            } catch (
                error: any
            ) {
                console.log(
                    "CREATE STORE CHAT ERROR:",
                    error?.response
                        ?.data ||
                        error?.message ||
                        error,
                );

                Alert.alert(
                    "Không thể mở chat",
                    error?.response
                        ?.data
                        ?.message ||
                        "Vui lòng thử lại.",
                );
            } finally {
                setChatLoading(
                    false,
                );
            }
        };

    // =====================================================
    // OPEN PROVIDER STORE
    // =====================================================

    const handleOpenStore =
        () => {
            const profileId =
                Number(
                    provider?.profileId ??
                        serviceDetail?.providerId,
                );

            if (
                !profileId ||
                !Number.isFinite(
                    profileId,
                )
            ) {
                Alert.alert(
                    "Thông báo",
                    "Không tìm thấy nhà cung cấp.",
                );

                return;
            }

            navigation.navigate(
                "UserProviderStore",
                {
                    profileId,
                },
            );
        };

    // =====================================================
    // BOOKING
    // =====================================================

    const handleBookNow =
        () => {
            if (
                provider?.status ===
                    "SUSPENDED" ||
                provider?.isOpen ===
                    false
            ) {
                return;
            }

            if (
                !selectedPackage
            ) {
                Alert.alert(
                    "Thông báo",
                    "Vui lòng chọn một gói dịch vụ.",
                );

                return;
            }

            console.log(
                "BOOK:",
                {
                    serviceId,

                    packageId:
                        selectedPackage
                            ?.packageId,

                    finalPrice:
                        discountedPrice,

                    note,
                },
            );

            /*
             * Khi tạo UserBookingCreate:
             *
             * navigation.navigate(
             *     "UserBookingCreate",
             *     {
             *         serviceId,
             *         packageId:
             *             selectedPackage.packageId,
             *         finalPrice:
             *             discountedPrice,
             *         note,
             *     },
             * );
             */
        };

    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {
        return (
            <UserLayout
                backgroundColor="#F5EFEB"
                keyboardAvoiding={false}
            >
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#587C8D"
                    />

                    <Text className="mt-3 text-xs text-[#587C8D]">
                        Đang tải thông tin dịch vụ...
                    </Text>
                </View>
            </UserLayout>
        );
    }

    if (!serviceDetail) {
        return (
            <UserLayout
                backgroundColor="#F5EFEB"
                keyboardAvoiding={false}
            >
                <View className="flex-1 items-center justify-center px-6">
                    <Text className="text-center text-sm font-bold text-[#2F416D]">
                        Không tìm thấy dịch vụ.
                    </Text>

                    <Pressable
                        onPress={() =>
                            navigation.goBack()
                        }
                        className="mt-4 rounded-xl bg-[#2F416D] px-5 py-3"
                    >
                        <Text className="text-xs font-bold text-white">
                            Quay lại
                        </Text>
                    </Pressable>
                </View>
            </UserLayout>
        );
    }

    // =====================================================
    // GALLERY
    // =====================================================

    const gallery = [
        serviceDetail?.imageUrl
            ? {
                  imageId:
                      "main",

                  imageUrl:
                      serviceDetail.imageUrl,
              }
            : null,

        ...(serviceDetail?.images ??
            []),
    ].filter(
        Boolean,
    ) as any[];

    const providerSuspended =
        provider?.status ===
            "SUSPENDED" ||
        provider?.isOpen ===
            false;

    // =====================================================
    // UI
    // =====================================================

    return (
        <UserLayout
            backgroundColor="#FFFFFF"
        >
            {/* HEADER */}

            <View className="h-14 flex-row items-center border-b border-[#CBD9E6] bg-white px-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB]"
                >
                    <ArrowLeft
                        size={20}
                        color="#587C8D"
                    />
                </Pressable>

                <Text className="ml-3 text-[19px] font-black text-[#2F416D]">
                    Ocean
                </Text>

                <Text className="mx-2 text-[#CBD9E6]">
                    |
                </Text>

                <Text
                    numberOfLines={1}
                    className="flex-1 text-[12px] font-semibold text-[#587C8D]"
                >
                    Chi tiết dịch vụ
                </Text>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    paddingBottom:
                        30,
                }}
            >
                {/* ================================================= */}
                {/* IMAGE */}
                {/* ================================================= */}

                <View className="bg-white p-4">
                    <Pressable
                        onPress={() =>
                            setPreviewImage(
                                activeImg,
                            )
                        }
                    >
                        <Image
                            source={{
                                uri:
                                    activeImg ||
                                    DEFAULT_IMAGE,
                            }}
                            className="h-[300px] w-full rounded-2xl bg-[#F5EFEB]"
                            resizeMode="cover"
                        />
                    </Pressable>

                    {gallery.length >
                        1 && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={
                                false
                            }
                            className="mt-3"
                        >
                            {gallery.map(
                                (
                                    image,
                                ) => {
                                    const uri =
                                        resolveUrl(
                                            image.imageUrl,
                                        ) ||
                                        DEFAULT_IMAGE;

                                    return (
                                        <Pressable
                                            key={
                                                image.imageId
                                            }
                                            onPress={() =>
                                                setActiveImg(
                                                    uri,
                                                )
                                            }
                                            className={`mr-2 overflow-hidden rounded-xl border-2 ${
                                                activeImg ===
                                                uri
                                                    ? "border-[#2F416D]"
                                                    : "border-transparent"
                                            }`}
                                        >
                                            <Image
                                                source={{
                                                    uri,
                                                }}
                                                className="h-16 w-16 bg-slate-100"
                                                resizeMode="cover"
                                            />
                                        </Pressable>
                                    );
                                },
                            )}
                        </ScrollView>
                    )}
                </View>

                {/* ================================================= */}
                {/* MAIN INFORMATION */}
                {/* ================================================= */}

                <View className="mx-3 rounded-2xl border border-[#CBD9E6] bg-white p-4">
                    <Text className="text-[17px] font-black leading-6 text-[#2F416D]">
                        {serviceDetail?.name ||
                            "Dịch vụ"}
                    </Text>

                    {/* RATING */}

                    <View className="mt-3 flex-row flex-wrap items-center">
                        <Text className="mr-1 text-[14px] font-black text-amber-500">
                            {ratingAvg.toFixed(
                                1,
                            )}
                        </Text>

                        <View className="flex-row">
                            {[1, 2, 3, 4, 5].map(
                                (
                                    star,
                                ) => (
                                    <Star
                                        key={
                                            star
                                        }
                                        size={
                                            13
                                        }
                                        color={
                                            ratingAvg >=
                                            star
                                                ? "#F59E0B"
                                                : "#CBD9E6"
                                        }
                                        fill={
                                            ratingAvg >=
                                            star
                                                ? "#F59E0B"
                                                : "transparent"
                                        }
                                    />
                                ),
                            )}
                        </View>

                        <View className="mx-2 h-4 w-px bg-[#CBD9E6]" />

                        <Text className="text-[9px] text-[#587C8D]">
                            {formatCount(
                                ratingCount,
                            )}{" "}
                            đánh giá
                        </Text>

                        <View className="mx-2 h-4 w-px bg-[#CBD9E6]" />

                        <Text className="text-[9px] text-[#587C8D]">
                            {formatCount(
                                bookingCount,
                            )}{" "}
                            lượt đặt
                        </Text>
                    </View>

                    {/* PRICE */}

                    {!!selectedPackage && (
                        <View className="mt-5">
                            <View className="flex-row flex-wrap items-center">
                                {hasDiscount && (
                                    <Text className="mr-2 text-[12px] text-[#587C8D] line-through">
                                        {originalPrice.toLocaleString(
                                            "vi-VN",
                                        )}
                                        đ
                                    </Text>
                                )}

                                <Text className="text-[24px] font-black text-red-500">
                                    {discountedPrice.toLocaleString(
                                        "vi-VN",
                                    )}
                                    đ
                                </Text>

                                {hasDiscount && (
                                    <View className="ml-2 rounded-md bg-red-500 px-2 py-1">
                                        <Text className="text-[9px] font-black text-white">
                                            {selectedPackage?.discountType ===
                                            "PERCENT"
                                                ? `-${Number(
                                                      selectedPackage.discountValue ??
                                                          0,
                                                  )}%`
                                                : `-${Number(
                                                      selectedPackage.discountAmount ??
                                                          selectedPackage.discountValue ??
                                                          0,
                                                  ).toLocaleString(
                                                      "vi-VN",
                                                  )}đ`}
                                        </Text>
                                    </View>
                                )}
                            </View>

                            {hasDiscount &&
                                discountRemaining && (
                                    <View className="mt-3 flex-row items-center rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                                        <Clock
                                            size={
                                                14
                                            }
                                            color="#EF4444"
                                        />

                                        <Text className="ml-2 text-[10px] text-[#587C8D]">
                                            Ưu đãi kết thúc sau:
                                        </Text>

                                        <Text className="ml-1 flex-1 text-[10px] font-black text-red-500">
                                            {
                                                discountRemaining
                                            }
                                        </Text>
                                    </View>
                                )}
                        </View>
                    )}

                    {/* LOCATION */}

                    <View className="mt-4 flex-row items-start border-b border-[#F5EFEB] pb-4">
                        <MapPin
                            size={15}
                            color="#587C8D"
                        />

                        <Text className="ml-2 flex-1 text-[11px] leading-5 text-[#587C8D]">
                            Khu vực hỗ trợ:{" "}

                            <Text className="font-bold text-[#2F416D]">
                                {
                                    location
                                }
                            </Text>
                        </Text>
                    </View>

                    {/* ================================================= */}
                    {/* PACKAGES */}
                    {/* ================================================= */}

                    <Text className="mt-5 text-[11px] font-black uppercase text-[#172033]">
                        Chọn gói dịch vụ
                    </Text>

                    {packages.length ===
                    0 ? (
                        <View className="mt-3 rounded-xl bg-[#F5EFEB] p-4">
                            <Text className="text-[10px] text-[#587C8D]">
                                Dịch vụ chưa có gói khả dụng.
                            </Text>
                        </View>
                    ) : (
                        <View className="mt-2">
                            {packages.map(
                                (
                                    pkg,
                                ) => {
                                    const selected =
                                        Number(
                                            selectedOpt,
                                        ) ===
                                        Number(
                                            pkg.packageId,
                                        );

                                    const packageHasDiscount =
                                        pkg.hasDiscount &&
                                        Number(
                                            pkg.discountedPrice,
                                        ) <
                                            Number(
                                                pkg.basePrice,
                                            );

                                    return (
                                        <Pressable
                                            key={
                                                pkg.packageId
                                            }
                                            onPress={() =>
                                                setSelectedOpt(
                                                    Number(
                                                        pkg.packageId,
                                                    ),
                                                )
                                            }
                                            className={`mb-2 rounded-xl border p-3 ${
                                                selected
                                                    ? "border-[#2F416D] bg-[#F5EFEB]"
                                                    : "border-[#CBD9E6] bg-white"
                                            }`}
                                        >
                                            <View className="flex-row">
                                                <View className="flex-1 pr-2">
                                                    <Text className="text-[12px] font-black text-[#2F416D]">
                                                        {
                                                            pkg.name
                                                        }
                                                    </Text>

                                                    {!!pkg.description && (
                                                        <Text
                                                            numberOfLines={
                                                                3
                                                            }
                                                            className="mt-1 text-[9px] leading-4 text-[#587C8D]"
                                                        >
                                                            {
                                                                pkg.description
                                                            }
                                                        </Text>
                                                    )}

                                                    <View className="mt-2 flex-row flex-wrap items-center">
                                                        <Star
                                                            size={
                                                                10
                                                            }
                                                            color="#F59E0B"
                                                            fill="#F59E0B"
                                                        />

                                                        <Text className="ml-1 text-[8px] text-[#587C8D]">
                                                            {Number(
                                                                pkg.ratingAvg ??
                                                                    0,
                                                            ).toFixed(
                                                                1,
                                                            )}
                                                        </Text>

                                                        <Text className="ml-2 text-[8px] text-[#587C8D]">
                                                            {formatCount(
                                                                pkg.ratingCount,
                                                            )}{" "}
                                                            đánh giá
                                                        </Text>

                                                        <Text className="ml-2 text-[8px] text-[#587C8D]">
                                                            {formatCount(
                                                                pkg.bookingCount,
                                                            )}{" "}
                                                            lượt đặt
                                                        </Text>
                                                    </View>
                                                </View>

                                                <View className="items-end">
                                                    <Text className="text-[8px] text-[#587C8D]">
                                                        {pkg.durationMinutes ??
                                                            0}{" "}
                                                        phút
                                                    </Text>

                                                    {packageHasDiscount ? (
                                                        <>
                                                            <Text className="mt-1 text-[8px] text-[#587C8D] line-through">
                                                                {Number(
                                                                    pkg.basePrice,
                                                                ).toLocaleString(
                                                                    "vi-VN",
                                                                )}
                                                                đ
                                                            </Text>

                                                            <Text className="text-[11px] font-black text-red-500">
                                                                {Number(
                                                                    pkg.discountedPrice,
                                                                ).toLocaleString(
                                                                    "vi-VN",
                                                                )}
                                                                đ
                                                            </Text>
                                                        </>
                                                    ) : (
                                                        <Text className="mt-2 text-[11px] font-black text-red-500">
                                                            {Number(
                                                                pkg.basePrice ??
                                                                    0,
                                                            ).toLocaleString(
                                                                "vi-VN",
                                                            )}
                                                            đ
                                                        </Text>
                                                    )}
                                                </View>
                                            </View>
                                        </Pressable>
                                    );
                                },
                            )}
                        </View>
                    )}

                    {/* NOTE */}

                    <View className="mt-4">
                        <View className="flex-row items-center">
                            <FileText
                                size={13}
                                color="#587C8D"
                            />

                            <Text className="ml-1 text-[10px] font-black uppercase text-[#587C8D]">
                                Ghi chú
                            </Text>
                        </View>

                        <TextInput
                            value={
                                note
                            }
                            onChangeText={
                                setNote
                            }
                            placeholder="Ghi chú của bạn nếu có..."
                            placeholderTextColor="#94A3B8"
                            multiline
                            textAlignVertical="top"
                            className="mt-2 min-h-[80px] rounded-xl border border-[#CBD9E6] bg-white p-3 text-[11px] text-[#2F416D]"
                        />
                    </View>

                    {/* ================================================= */}
                    {/* BOOK / FAVORITE */}
                    {/* ================================================= */}

                    <View className="mt-5 border-t border-dashed border-[#CBD9E6] pt-4">
                        <View className="flex-row items-end justify-between">
                            <Text className="text-[10px] text-[#587C8D]">
                                Tổng thanh toán
                            </Text>

                            <Text className="text-[23px] font-black text-red-500">
                                {selectedPackage
                                    ? `${discountedPrice.toLocaleString(
                                          "vi-VN",
                                      )}đ`
                                    : "—"}
                            </Text>
                        </View>

                        <View className="mt-3 flex-row">
                            <Pressable
                                disabled={
                                    favoriteLoading
                                }
                                onPress={() =>
                                    void handleToggleFavorite()
                                }
                                className={`mr-2 h-12 flex-1 flex-row items-center justify-center rounded-xl border ${
                                    liked
                                        ? "border-red-300 bg-red-50"
                                        : "border-[#CBD9E6] bg-[#F5EFEB]"
                                }`}
                            >
                                {favoriteLoading ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#EF4444"
                                    />
                                ) : (
                                    <>
                                        <Heart
                                            size={
                                                16
                                            }
                                            color={
                                                liked
                                                    ? "#EF4444"
                                                    : "#2F416D"
                                            }
                                            fill={
                                                liked
                                                    ? "#EF4444"
                                                    : "transparent"
                                            }
                                        />

                                        <Text
                                            className={`ml-2 text-[10px] font-black ${
                                                liked
                                                    ? "text-red-500"
                                                    : "text-[#2F416D]"
                                            }`}
                                        >
                                            {liked
                                                ? "Đã yêu thích"
                                                : "Yêu thích"}
                                        </Text>
                                    </>
                                )}
                            </Pressable>

                            <Pressable
                                disabled={
                                    providerSuspended ||
                                    !selectedPackage
                                }
                                onPress={
                                    handleBookNow
                                }
                                className={`h-12 flex-1 flex-row items-center justify-center rounded-xl ${
                                    providerSuspended ||
                                    !selectedPackage
                                        ? "bg-slate-300"
                                        : "bg-[#2F416D]"
                                }`}
                            >
                                <CreditCard
                                    size={
                                        16
                                    }
                                    color="#FFFFFF"
                                />

                                <Text className="ml-2 text-[10px] font-black text-white">
                                    {providerSuspended
                                        ? "Tạm ngừng"
                                        : "Đặt lịch ngay"}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>

                {/* ================================================= */}
                {/* DESCRIPTION */}
                {/* ================================================= */}

                <Section title="Mô tả chi tiết dịch vụ">
                    {!!serviceDetail?.description && (
                        <Text className="text-[11px] leading-5 text-[#2F416D]">
                            {
                                serviceDetail.description
                            }
                        </Text>
                    )}

                    {!!serviceDetail?.steps && (
                        <DetailBlock
                            icon={
                                <ListOrdered
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            title="Quy trình thực hiện"
                            value={
                                serviceDetail.steps
                            }
                        />
                    )}

                    {!!serviceDetail?.condition && (
                        <DetailBlock
                            icon={
                                <FileText
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            title="Điều kiện áp dụng"
                            value={
                                serviceDetail.condition
                            }
                        />
                    )}

                    {!!serviceDetail?.policy && (
                        <DetailBlock
                            icon={
                                <ShieldCheck
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            title="Chính sách bảo hành dịch vụ"
                            value={
                                serviceDetail.policy
                            }
                        />
                    )}

                    {!!serviceDetail?.notes && (
                        <View className="mt-3 rounded-xl border border-[#CBD9E6] bg-[#F5EFEB] p-3">
                            <Text className="text-[10px] font-black text-[#2F416D]">
                                Lưu ý sử dụng dịch vụ
                            </Text>

                            <Text className="mt-2 text-[10px] leading-5 text-[#2F416D]">
                                {
                                    serviceDetail.notes
                                }
                            </Text>
                        </View>
                    )}
                </Section>

                {/* ================================================= */}
                {/* REVIEWS */}
                {/* ================================================= */}

                <Section
                    title={`Đánh giá của khách hàng (${formatCount(
                        ratingCount,
                    )})`}
                >
                    <View className="rounded-xl border border-red-100 bg-red-50/40 p-3">
                        <Text className="text-center text-[27px] font-black text-red-500">
                            {ratingAvg.toFixed(
                                1,
                            )}

                            <Text className="text-[11px] font-medium text-[#587C8D]">
                                {" "}
                                trên 5
                            </Text>
                        </Text>

                        <View className="mt-1 flex-row justify-center">
                            {[1, 2, 3, 4, 5].map(
                                (
                                    star,
                                ) => (
                                    <Star
                                        key={
                                            star
                                        }
                                        size={
                                            15
                                        }
                                        color={
                                            ratingAvg >=
                                            star
                                                ? "#F59E0B"
                                                : "#CBD9E6"
                                        }
                                        fill={
                                            ratingAvg >=
                                            star
                                                ? "#F59E0B"
                                                : "transparent"
                                        }
                                    />
                                ),
                            )}
                        </View>
                    </View>

                    {/* REVIEW FILTER */}

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={
                            false
                        }
                        className="mt-3"
                    >
                        {[
                            [
                                "all",
                                `Tất cả (${reviews.length})`,
                            ],

                            [
                                "5star",
                                "5 Sao",
                            ],

                            [
                                "4star",
                                "4 Sao",
                            ],

                            [
                                "3star",
                                "3 Sao",
                            ],

                            [
                                "2star",
                                "2 Sao",
                            ],

                            [
                                "1star",
                                "1 Sao",
                            ],

                            [
                                "hasImage",
                                "Có hình ảnh",
                            ],

                            [
                                "hasContent",
                                "Có bình luận",
                            ],
                        ].map(
                            (
                                [
                                    key,
                                    label,
                                ],
                            ) => (
                                <Pressable
                                    key={
                                        key
                                    }
                                    onPress={() => {
                                        setActiveFilter(
                                            key,
                                        );

                                        setCurrentPage(
                                            1,
                                        );
                                    }}
                                    className={`mr-2 rounded-lg border px-3 py-2 ${
                                        activeFilter ===
                                        key
                                            ? "border-red-500 bg-red-500"
                                            : "border-[#CBD9E6] bg-white"
                                    }`}
                                >
                                    <Text
                                        className={`text-[9px] font-bold ${
                                            activeFilter ===
                                            key
                                                ? "text-white"
                                                : "text-[#2F416D]"
                                        }`}
                                    >
                                        {
                                            label
                                        }
                                    </Text>
                                </Pressable>
                            ),
                        )}
                    </ScrollView>

                    {/* REVIEW LIST */}

                    <View className="mt-4">
                        {currentReviews.length ===
                        0 ? (
                            <Text className="py-8 text-center text-[10px] text-[#587C8D]">
                                Không tìm thấy đánh giá phù hợp.
                            </Text>
                        ) : (
                            currentReviews.map(
                                (
                                    review,
                                ) => (
                                    <ReviewCard
                                        key={
                                            review.reviewId
                                        }
                                        review={
                                            review
                                        }
                                        currentUserId={
                                            user?.authId
                                        }
                                        onHelpful={() =>
                                            void handleHelpful(
                                                review,
                                            )
                                        }
                                        onImagePress={
                                            setPreviewImage
                                        }
                                    />
                                ),
                            )
                        )}
                    </View>

                    {/* PAGE */}

                    {totalPages >
                        1 && (
                        <View className="mt-3 flex-row items-center justify-end border-t border-[#F5EFEB] pt-3">
                            <Pressable
                                disabled={
                                    currentPage ===
                                    1
                                }
                                onPress={() =>
                                    setCurrentPage(
                                        (
                                            page,
                                        ) =>
                                            Math.max(
                                                1,
                                                page -
                                                    1,
                                            ),
                                    )
                                }
                                className="h-8 w-8 items-center justify-center rounded-lg border border-[#CBD9E6]"
                            >
                                <ChevronLeft
                                    size={
                                        15
                                    }
                                    color="#587C8D"
                                />
                            </Pressable>

                            <Text className="mx-3 text-[10px] font-black text-[#2F416D]">
                                {
                                    currentPage
                                }{" "}
                                /{" "}
                                {
                                    totalPages
                                }
                            </Text>

                            <Pressable
                                disabled={
                                    currentPage ===
                                    totalPages
                                }
                                onPress={() =>
                                    setCurrentPage(
                                        (
                                            page,
                                        ) =>
                                            Math.min(
                                                totalPages,
                                                page +
                                                    1,
                                            ),
                                    )
                                }
                                className="h-8 w-8 items-center justify-center rounded-lg border border-[#CBD9E6]"
                            >
                                <ChevronRight
                                    size={
                                        15
                                    }
                                    color="#587C8D"
                                />
                            </Pressable>
                        </View>
                    )}
                </Section>

                {/* ================================================= */}
                {/* PROVIDER */}
                {/* ================================================= */}

                <View className="mx-3 mt-3 rounded-2xl border border-[#CBD9E6] bg-white p-4">
                    <View className="flex-row items-center border-b border-[#F5EFEB] pb-4">
                        <Image
                            source={{
                                uri:
                                    resolveUrl(
                                        provider?.avatarUrl,
                                    ) ||
                                    DEFAULT_AVATAR,
                            }}
                            className="h-14 w-14 rounded-full border border-[#CBD9E6] bg-slate-100"
                            resizeMode="cover"
                        />

                        <View className="ml-3 flex-1">
                            <Text
                                numberOfLines={
                                    1
                                }
                                className="text-[13px] font-black text-[#172033]"
                            >
                                {provider?.shopName ||
                                    "Nhà cung cấp"}
                            </Text>

                            <Text
                                numberOfLines={
                                    2
                                }
                                className="mt-1 text-[9px] leading-4 text-[#587C8D]"
                            >
                                {provider?.description ||
                                    "Chưa có mô tả"}
                            </Text>
                        </View>
                    </View>

                    <ProviderStat
                        label="Đánh giá Shop"
                        value={`${Number(
                            provider?.ratingAvg ??
                                0,
                        ).toFixed(
                            1,
                        )} / 5.0`}
                    />

                    <ProviderStat
                        label="Lượt đánh giá"
                        value={`${Number(
                            provider?.ratingCount ??
                                0,
                        ).toLocaleString(
                            "vi-VN",
                        )}`}
                    />

                    <ProviderStat
                        label="Trạng thái"
                        value={
                            provider?.status ===
                            "SUSPENDED"
                                ? "Tạm ngừng"
                                : provider?.isOpen
                                  ? "Đang mở cửa"
                                  : "Đã đóng cửa"
                        }
                    />

                    {/* CHAT + STORE */}

                    <View className="mt-4 flex-row">
                        <Pressable
                            disabled={
                                chatLoading
                            }
                            onPress={() =>
                                void handleChatNow()
                            }
                            className="mr-2 h-11 flex-1 flex-row items-center justify-center rounded-xl border border-[#2F416D] bg-white"
                        >
                            {chatLoading ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#2F416D"
                                />
                            ) : (
                                <>
                                    <MessageCircle
                                        size={
                                            14
                                        }
                                        color="#2F416D"
                                    />

                                    <Text className="ml-1.5 text-[9px] font-black text-[#2F416D]">
                                        Chat ngay
                                    </Text>
                                </>
                            )}
                        </Pressable>

                        <Pressable
                            onPress={
                                handleOpenStore
                            }
                            className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D]"
                        >
                            <Store
                                size={
                                    14
                                }
                                color="#FFFFFF"
                            />

                            <Text className="ml-1.5 text-[9px] font-black text-white">
                                Xem cửa hàng
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* ================================================= */}
                {/* SIMILAR SERVICES */}
                {/* ================================================= */}

                <View className="mx-3">
                    <SimilarServices
                        serviceId={
                            serviceId
                        }
                        onOpenService={(
                            nextId,
                        ) =>
                            navigation.push(
                                "UserServiceDetail",
                                {
                                    serviceId:
                                        Number(
                                            nextId,
                                        ),
                                },
                            )
                        }
                    />
                </View>
            </ScrollView>

            {/* ================================================= */}
            {/* IMAGE PREVIEW */}
            {/* ================================================= */}

            <Modal
                visible={
                    !!previewImage
                }
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() =>
                    setPreviewImage(
                        null,
                    )
                }
            >
                <View className="flex-1 items-center justify-center bg-black/90 p-4">
                    <Image
                        source={{
                            uri:
                                previewImage ||
                                DEFAULT_IMAGE,
                        }}
                        className="h-[500px] w-full"
                        resizeMode="contain"
                    />

                    <Pressable
                        onPress={() =>
                            setPreviewImage(
                                null,
                            )
                        }
                        className="absolute right-5 top-14 h-10 w-10 items-center justify-center rounded-full bg-white/20"
                    >
                        <X
                            size={22}
                            color="#FFFFFF"
                        />
                    </Pressable>
                </View>
            </Modal>
        </UserLayout>
    );
}

// =====================================================
// SECTION
// =====================================================

function Section({
    title,
    children,
}: {
    title: string;
    children:
        React.ReactNode;
}) {
    return (
        <View className="mx-3 mt-3 rounded-2xl border border-[#CBD9E6] bg-white p-4">
            <View className="mb-4 rounded-lg border-l-4 border-[#2F416D] bg-[#F5EFEB] p-3">
                <Text className="text-[13px] font-black text-[#2F416D]">
                    {title}
                </Text>
            </View>

            {children}
        </View>
    );
}

// =====================================================
// DETAIL BLOCK
// =====================================================

function DetailBlock({
    icon,
    title,
    value,
}: {
    icon:
        React.ReactNode;

    title: string;

    value: string;
}) {
    return (
        <View className="mt-4">
            <View className="flex-row items-center">
                {icon}

                <Text className="ml-1.5 text-[10px] font-black uppercase text-[#2F416D]">
                    {title}
                </Text>
            </View>

            <Text className="mt-2 text-[11px] leading-5 text-[#2F416D]">
                {value}
            </Text>
        </View>
    );
}

// =====================================================
// PROVIDER STAT
// =====================================================

function ProviderStat({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <View className="mt-3 flex-row items-center justify-between">
            <Text className="text-[10px] text-[#587C8D]">
                {label}:
            </Text>

            <Text className="text-[10px] font-black text-[#2F416D]">
                {value}
            </Text>
        </View>
    );
}

// =====================================================
// REVIEW CARD
// =====================================================

function ReviewCard({
    review,
    currentUserId,
    onHelpful,
    onImagePress,
}: any) {
    const images =
        review.images ||
        review.imageUrls ||
        [];

    return (
        <View className="mb-4 border-b border-[#CBD9E6]/40 pb-4">
            <View className="flex-row items-start">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#CBD9E6]">
                    <User
                        size={17}
                        color="#587C8D"
                    />
                </View>

                <View className="ml-3 flex-1">
                    <View className="flex-row justify-between">
                        <Text
                            numberOfLines={
                                1
                            }
                            className="flex-1 text-[11px] font-black text-[#2F416D]"
                        >
                            {review.displayName ||
                                "Khách hàng ẩn danh"}
                        </Text>

                        <Text className="ml-2 text-[8px] text-[#587C8D]">
                            {formatReviewDate(
                                review.createdAt,
                            )}
                        </Text>
                    </View>

                    <View className="mt-1 flex-row">
                        {[1, 2, 3, 4, 5].map(
                            (
                                star,
                            ) => (
                                <Star
                                    key={
                                        star
                                    }
                                    size={
                                        10
                                    }
                                    color={
                                        Number(
                                            review.rating,
                                        ) >=
                                        star
                                            ? "#F59E0B"
                                            : "#CBD9E6"
                                    }
                                    fill={
                                        Number(
                                            review.rating,
                                        ) >=
                                        star
                                            ? "#F59E0B"
                                            : "transparent"
                                    }
                                />
                            ),
                        )}
                    </View>

                    {!!review.comment && (
                        <Text className="mt-2 text-[10px] leading-5 text-[#2F416D]">
                            {
                                review.comment
                            }
                        </Text>
                    )}

                    {images.length >
                        0 && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={
                                false
                            }
                            className="mt-2"
                        >
                            {images.map(
                                (
                                    img:
                                        string,
                                    index:
                                        number,
                                ) => {
                                    const uri =
                                        resolveUrl(
                                            img,
                                        ) ??
                                        img;

                                    return (
                                        <Pressable
                                            key={
                                                `${uri}-${index}`
                                            }
                                            onPress={() =>
                                                onImagePress(
                                                    uri,
                                                )
                                            }
                                        >
                                            <Image
                                                source={{
                                                    uri,
                                                }}
                                                className="mr-2 h-20 w-20 rounded-lg border border-[#CBD9E6] bg-slate-100"
                                                resizeMode="cover"
                                            />
                                        </Pressable>
                                    );
                                },
                            )}
                        </ScrollView>
                    )}

                    <Pressable
                        disabled={
                            Number(
                                review.userId,
                            ) ===
                            Number(
                                currentUserId,
                            )
                        }
                        onPress={
                            onHelpful
                        }
                        className="mt-3 flex-row items-center"
                    >
                        <ThumbsUp
                            size={
                                13
                            }
                            color={
                                review.helpfulByCurrentUser
                                    ? "#2563EB"
                                    : "#587C8D"
                            }
                            fill={
                                review.helpfulByCurrentUser
                                    ? "#2563EB"
                                    : "transparent"
                            }
                        />

                        <Text
                            className={`ml-1 text-[9px] font-bold ${
                                review.helpfulByCurrentUser
                                    ? "text-blue-600"
                                    : "text-[#587C8D]"
                            }`}
                        >
                            Hữu ích (
                            {review.helpfulCount ??
                                0}
                            )
                        </Text>
                    </Pressable>
                </View>
            </View>

            {!!review.reply && (
                <View className="ml-12 mt-3 rounded-r-xl border-l-2 border-[#2F416D] bg-[#F5EFEB] p-3">
                    <View className="flex-row items-center">
                        <CornerDownRight
                            size={
                                13
                            }
                            color="#587C8D"
                        />

                        <Text className="ml-1 text-[9px] font-black text-[#2F416D]">
                            Phản hồi của nhà cung cấp
                        </Text>
                    </View>

                    <Text className="ml-4 mt-1 text-[9px] leading-4 text-[#587C8D]">
                        {
                            review.reply
                        }
                    </Text>
                </View>
            )}
        </View>
    );
}