import {
    CalendarCheck,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Heart,
    ShoppingBag,
    Store,
    Tag,
    Trash2,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";

import UserNotificationModal from "../../components/notification/UserNotificationModal";

import UserScreenHeader from "../../components/user/header/UserScreenHeader";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

// =====================================================
// CONFIG
// =====================================================

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

// =====================================================
// TYPES
// =====================================================

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserFavorites"
    >;

type FavoriteService = {
    id: number;

    title: string;

    type: string;

    minPrice?:
        | number
        | null;

    packageCount?: number;

    desc: string;

    image: string;
};

type FavoriteProvider = {
    providerId:
        | number
        | string;

    providerName:
        string;

    role:
        string;

    avatar:
        string;

    services:
        FavoriteService[];
};

type DisplayedService =
    FavoriteService & {
        providerId:
            | number
            | string;

        providerName:
            string;

        providerAvatar:
            string;

        providerRole:
            string;
    };

// =====================================================
// SCREEN
// =====================================================

export default function UserFavoritesScreen({
    navigation,
}: Props) {
    const {
        accessToken,
        logout,
    } =
        useAuth();

    // =================================================
    // FAVORITES
    // =================================================

    const [
        favorites,
        setFavorites,
    ] =
        useState<
            FavoriteProvider[]
        >([]);

    const [
        selectedProviderId,
        setSelectedProviderId,
    ] =
        useState<
            number |
            string
        >(
            "all",
        );

    // =================================================
    // UI
    // =================================================

    const [
        loading,
        setLoading,
    ] =
        useState(
            true,
        );

    const [
        providerFilterOpen,
        setProviderFilterOpen,
    ] =
        useState(
            false,
        );

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(
            false,
        );

    const notificationSections:
        any[] =
        [];

    // =================================================
    // TOAST
    // =================================================

    const [
        toastMessage,
        setToastMessage,
    ] =
        useState<
            string | null
        >(
            null,
        );

    const toastTimer =
        useRef<
            ReturnType<
                typeof setTimeout
            > | null
        >(
            null,
        );

    // =================================================
    // IMAGE URL
    // =================================================

    const buildImageUrl = (
        url?: string | null,
    ) => {
        if (
            !url
        ) {
            return "";
        }

        if (
            url.startsWith(
                "http://",
            ) ||
            url.startsWith(
                "https://",
            ) ||
            url.startsWith(
                "file:",
            )
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    // =================================================
    // TOAST
    // =================================================

    const showToast = (
        message:
            string,
    ) => {
        if (
            toastTimer.current
        ) {
            clearTimeout(
                toastTimer.current,
            );
        }

        setToastMessage(
            message,
        );

        toastTimer.current =
            setTimeout(
                () => {
                    setToastMessage(
                        null,
                    );
                },
                4000,
            );
    };

    useEffect(() => {
        return () => {
            if (
                toastTimer.current
            ) {
                clearTimeout(
                    toastTimer.current,
                );
            }
        };
    }, []);

    // =================================================
    // LOAD FAVORITES
    // =================================================

    const loadFavorites =
        async () => {
            try {
                setLoading(
                    true,
                );

                if (
                    !accessToken
                ) {
                    return;
                }

                const data =
                    await getFavoriteServices();

                const grouped:
                    Record<
                        string,
                        FavoriteProvider
                    > =
                    {};

                data.forEach(
                    (
                        item:
                            any,
                    ) => {
                        const providerId =
                            item.providerId ??
                            "unknown";

                        const key =
                            String(
                                providerId,
                            );

                        if (
                            !grouped[
                                key
                            ]
                        ) {
                            grouped[
                                key
                            ] =
                                {
                                    providerId,

                                    providerName:
                                        item.providerName ||
                                        "Nhà cung cấp",

                                    role:
                                        item.parentCategoryName ||
                                        item.categoryName ||
                                        "Dịch vụ tại nhà",

                                    avatar:
                                        buildImageUrl(
                                            item.providerAvatar,
                                        ),

                                    services:
                                        [],
                                };
                        }

                        grouped[
                            key
                        ].services.push(
                            {
                                id:
                                    Number(
                                        item.serviceId,
                                    ),

                                title:
                                    item.serviceName ||
                                    "Dịch vụ",

                                type:
                                    item.categoryName ||
                                    "DỊCH VỤ",

                                minPrice:
                                    item.minPrice,

                                packageCount:
                                    item.packageCount ??
                                    0,

                                desc:
                                    item.shortDescription ||
                                    "Chưa có mô tả",

                                image:
                                    buildImageUrl(
                                        item.serviceImageUrl,
                                    ),
                            },
                        );
                    },
                );

                setFavorites(
                    Object.values(
                        grouped,
                    ),
                );
            } catch (
                error:
                    any
            ) {
                console.error(
                    "Lỗi tải danh sách yêu thích:",
                    error,
                );

                if (
                    error
                        ?.response
                        ?.status ===
                        401 ||
                    error
                        ?.response
                        ?.status ===
                        403
                ) {
                    await logout();

                    return;
                }

                showToast(
                    "Không thể tải danh sách yêu thích.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        if (
            !accessToken
        ) {
            setLoading(
                false,
            );

            return;
        }

        void loadFavorites();
    }, [
        accessToken,
    ]);

    // =================================================
    // TOTAL SERVICES
    // =================================================

    const totalAllServicesCount =
        useMemo(
            () =>
                favorites.reduce(
                    (
                        sum,
                        provider,
                    ) =>
                        sum +
                        provider
                            .services
                            .length,
                    0,
                ),
            [
                favorites,
            ],
        );

    // =================================================
    // DISPLAY SERVICES
    // =================================================

    const displayedServices:
        DisplayedService[] =
        useMemo(
            () =>
                favorites.flatMap(
                    (
                        provider,
                    ) => {
                        if (
                            selectedProviderId !==
                                "all" &&
                            String(
                                provider.providerId,
                            ) !==
                                String(
                                    selectedProviderId,
                                )
                        ) {
                            return [];
                        }

                        return provider.services.map(
                            (
                                service,
                            ) => ({
                                ...service,

                                providerId:
                                    provider.providerId,

                                providerName:
                                    provider.providerName,

                                providerAvatar:
                                    provider.avatar,

                                providerRole:
                                    provider.role,
                            }),
                        );
                    },
                ),
            [
                favorites,
                selectedProviderId,
            ],
        );

    // =================================================
    // CURRENT PROVIDER
    // =================================================

    const selectedProvider =
        favorites.find(
            (
                provider,
            ) =>
                String(
                    provider.providerId,
                ) ===
                String(
                    selectedProviderId,
                ),
        );

    // =================================================
    // REMOVE FAVORITE SERVICE
    // =================================================

    const handleRemoveService =
        (
            providerId:
                | number
                | string,

            serviceId:
                number,
        ) => {
            Alert.alert(
                "Xóa khỏi yêu thích",
                "Bạn có chắc muốn xóa dịch vụ này khỏi danh sách yêu thích?",
                [
                    {
                        text:
                            "Hủy",

                        style:
                            "cancel",
                    },

                    {
                        text:
                            "Xóa",

                        style:
                            "destructive",

                        onPress:
                            async () => {
                                try {
                                    if (
                                        !accessToken
                                    ) {
                                        return;
                                    }

                                    await removeFavoriteService(
                                        serviceId,
                                    );

                                    setFavorites(
                                        (
                                            previous,
                                        ) =>
                                            previous
                                                .map(
                                                    (
                                                        provider,
                                                    ) => ({
                                                        ...provider,

                                                        services:
                                                            provider.services.filter(
                                                                (
                                                                    service,
                                                                ) =>
                                                                    Number(
                                                                        service.id,
                                                                    ) !==
                                                                    Number(
                                                                        serviceId,
                                                                    ),
                                                            ),
                                                    }),
                                                )
                                                .filter(
                                                    (
                                                        provider,
                                                    ) =>
                                                        provider.services.length >
                                                        0,
                                                ),
                                    );

                                    if (
                                        String(
                                            selectedProviderId,
                                        ) ===
                                        String(
                                            providerId,
                                        )
                                    ) {
                                        const provider =
                                            favorites.find(
                                                (
                                                    item,
                                                ) =>
                                                    String(
                                                        item.providerId,
                                                    ) ===
                                                    String(
                                                        providerId,
                                                    ),
                                            );

                                        if (
                                            provider &&
                                            provider.services.length <=
                                                1
                                        ) {
                                            setSelectedProviderId(
                                                "all",
                                            );
                                        }
                                    }

                                    showToast(
                                        "Đã xóa dịch vụ khỏi danh mục yêu thích.",
                                    );
                                } catch (
                                    error
                                ) {
                                    console.error(
                                        "Lỗi xóa yêu thích:",
                                        error,
                                    );

                                    showToast(
                                        "Không thể xóa dịch vụ.",
                                    );
                                }
                            },
                    },
                ],
            );
        };

    // =================================================
    // REMOVE EMPTY PROVIDER
    // =================================================

    const handleRemoveProvider =
        (
            providerId:
                | number
                | string,
        ) => {
            setFavorites(
                (
                    previous,
                ) =>
                    previous.filter(
                        (
                            provider,
                        ) =>
                            String(
                                provider.providerId,
                            ) !==
                            String(
                                providerId,
                            ),
                    ),
            );

            if (
                String(
                    selectedProviderId,
                ) ===
                String(
                    providerId,
                )
            ) {
                setSelectedProviderId(
                    "all",
                );
            }

            showToast(
                "Đã xóa đối tác khỏi danh sách yêu thích.",
            );
        };

    // =================================================
    // SERVICE DETAIL
    // =================================================

    const handleGoToServiceDetail =
        (
            service:
                DisplayedService,
        ) => {
            navigation.navigate(
                "UserServiceDetail",
                {
                    serviceId:
                        Number(
                            service.id,
                        ),
                },
            );
        };

    // =================================================
    // INITIALS
    // =================================================

    const getInitials = (
        name?: string,
    ) => {
        if (
            !name
        ) {
            return "??";
        }

        return name
            .split(
                " ",
            )
            .filter(
                Boolean,
            )
            .map(
                (
                    part,
                ) =>
                    part[
                        0
                    ],
            )
            .join(
                "",
            )
            .slice(
                0,
                2,
            )
            .toUpperCase();
    };

    // =================================================
    // BACK
    // =================================================

    const handleBack =
        () => {
            navigation.navigate(
                "UserTabs",
                {
                    openProfileDrawer:
                        true,
                },
            );
        };

    // =================================================
    // FAVORITE ACTION
    // =================================================

    const handleFavoritePress =
        () => {
            /*
             * Đang ở trang Favorites.
             * Không cần điều hướng lại.
             */
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
            keyboardAvoiding={
                false
            }
        >
            <View className="flex-1 bg-[#F8FAFC]">
                {/* ================================= */}
                {/* COMMON HEADER */}
                {/* ================================= */}

                <UserScreenHeader
                    title="Dịch vụ yêu thích"
                    onBack={
                        handleBack
                    }
                    favoriteActive
                    onFavoritePress={
                        handleFavoritePress
                    }
                    onNotificationPress={() =>
                        setNotificationVisible(
                            true,
                        )
                    }
                />

                {/* ================================= */}
                {/* TOAST */}
                {/* ================================= */}

                {!!toastMessage && (
                    <View className="absolute left-4 right-4 top-16 z-50 flex-row items-center rounded-2xl bg-[#2F416D] px-4 py-3 shadow-lg">
                        <CheckCircle2
                            size={
                                17
                            }
                            color="#34D399"
                        />

                        <Text className="ml-2 flex-1 text-xs font-semibold text-white">
                            {
                                toastMessage
                            }
                        </Text>

                        <Pressable
                            onPress={() =>
                                setToastMessage(
                                    null,
                                )
                            }
                            hitSlop={
                                8
                            }
                        >
                            <X
                                size={
                                    16
                                }
                                color="#CBD9E6"
                            />
                        </Pressable>
                    </View>
                )}

                {/* ================================= */}
                {/* LOADING */}
                {/* ================================= */}

                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-xs text-[#64748B]">
                            Đang tải dịch vụ yêu thích...
                        </Text>
                    </View>
                ) : (
                    /* ================================= */
                    /* CONTENT */
                    /* ================================= */

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            padding:
                                16,

                            paddingBottom:
                                35,
                        }}
                    >
                        {/* ================================= */}
                        {/* SUMMARY */}
                        {/* ================================= */}

                        <View className="mb-4 flex-row gap-3">
                            <SummaryCard
                                icon={
                                    Heart
                                }
                                value={
                                    totalAllServicesCount
                                }
                                label="Dịch vụ"
                            />

                            <SummaryCard
                                icon={
                                    Store
                                }
                                value={
                                    favorites.length
                                }
                                label="Nhà cung cấp"
                            />
                        </View>

                        {/* ================================= */}
                        {/* PROVIDER FILTER */}
                        {/* ================================= */}

                        <View className="mb-4 rounded-2xl border border-[#CBD9E6]/50 bg-white">
                            <Pressable
                                onPress={() =>
                                    setProviderFilterOpen(
                                        (
                                            current,
                                        ) =>
                                            !current,
                                    )
                                }
                                className="flex-row items-center px-4 py-3.5 active:bg-slate-50"
                            >
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#CBD9E6]/40">
                                    <Store
                                        size={
                                            18
                                        }
                                        color="#587C8D"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[10px] font-bold uppercase text-[#587C8D]">
                                        Nhà cung cấp
                                    </Text>

                                    <Text
                                        numberOfLines={
                                            1
                                        }
                                        className="mt-1 text-sm font-bold text-[#172033]"
                                    >
                                        {selectedProviderId ===
                                        "all"
                                            ? "Tất cả nhà cung cấp"
                                            : selectedProvider
                                                  ?.providerName ||
                                              "Nhà cung cấp"}
                                    </Text>
                                </View>

                                <ChevronDown
                                    size={
                                        19
                                    }
                                    color="#64748B"
                                />
                            </Pressable>

                            {providerFilterOpen && (
                                <View className="border-t border-slate-100 px-2 pb-2 pt-1">
                                    <ProviderItem
                                        selected={
                                            selectedProviderId ===
                                            "all"
                                        }
                                        name="Tất cả nhà cung cấp"
                                        role={`${totalAllServicesCount} dịch vụ`}
                                        count={
                                            totalAllServicesCount
                                        }
                                        onPress={() => {
                                            setSelectedProviderId(
                                                "all",
                                            );

                                            setProviderFilterOpen(
                                                false,
                                            );
                                        }}
                                    />

                                    {favorites.map(
                                        (
                                            provider,
                                        ) => (
                                            <ProviderItem
                                                key={
                                                    provider.providerId
                                                }
                                                selected={
                                                    String(
                                                        selectedProviderId,
                                                    ) ===
                                                    String(
                                                        provider.providerId,
                                                    )
                                                }
                                                name={
                                                    provider.providerName
                                                }
                                                role={
                                                    provider.role
                                                }
                                                avatar={
                                                    provider.avatar
                                                }
                                                initials={
                                                    getInitials(
                                                        provider.providerName,
                                                    )
                                                }
                                                count={
                                                    provider
                                                        .services
                                                        .length
                                                }
                                                onPress={() => {
                                                    setSelectedProviderId(
                                                        provider.providerId,
                                                    );

                                                    setProviderFilterOpen(
                                                        false,
                                                    );
                                                }}
                                                onRemove={
                                                    provider
                                                        .services
                                                        .length ===
                                                    0
                                                        ? () =>
                                                              handleRemoveProvider(
                                                                  provider.providerId,
                                                              )
                                                        : undefined
                                                }
                                            />
                                        ),
                                    )}
                                </View>
                            )}
                        </View>

                        {/* ================================= */}
                        {/* SECTION TITLE */}
                        {/* ================================= */}

                        <View className="mb-3 flex-row items-center">
                            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#CBD9E6]/40">
                                <ShoppingBag
                                    size={
                                        18
                                    }
                                    color="#2F416D"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-base font-black text-[#172033]">
                                    Danh mục dịch vụ yêu thích
                                </Text>

                                <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                    {
                                        displayedServices.length
                                    }{" "}
                                    dịch vụ đang hiển thị
                                </Text>
                            </View>
                        </View>

                        {/* ================================= */}
                        {/* SERVICES */}
                        {/* ================================= */}

                        {displayedServices.length >
                        0 ? (
                            displayedServices.map(
                                (
                                    service,
                                ) => (
                                    <FavoriteServiceCard
                                        key={
                                            service.id
                                        }
                                        service={
                                            service
                                        }
                                        showProvider={
                                            selectedProviderId ===
                                            "all"
                                        }
                                        onRemove={() =>
                                            handleRemoveService(
                                                service.providerId,
                                                service.id,
                                            )
                                        }
                                        onOpen={() =>
                                            handleGoToServiceDetail(
                                                service,
                                            )
                                        }
                                    />
                                ),
                            )
                        ) : (
                            <View className="items-center rounded-3xl border border-[#CBD9E6]/40 bg-white px-5 py-12">
                                <View className="h-16 w-16 items-center justify-center rounded-full bg-[#F5EFEB]">
                                    <ShoppingBag
                                        size={
                                            28
                                        }
                                        color="#94A3B8"
                                    />
                                </View>

                                <Text className="mt-4 text-sm font-bold text-[#172033]">
                                    Không tìm thấy dịch vụ yêu thích
                                </Text>

                                <Text className="mt-2 max-w-[280px] text-center text-[11px] leading-5 text-[#64748B]">
                                    Nhà cung cấp này hiện chưa có dịch vụ nào trong danh sách yêu thích.
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                )}

                {/* ================================= */}
                {/* NOTIFICATION */}
                {/* ================================= */}

                <UserNotificationModal
                    visible={
                        notificationVisible
                    }
                    onClose={() =>
                        setNotificationVisible(
                            false,
                        )
                    }
                    sections={
                        notificationSections
                    }
                />
            </View>
        </UserLayout>
    );
}

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({
    icon: Icon,
    value,
    label,
}: any) {
    return (
        <View className="flex-1 rounded-2xl border border-[#CBD9E6]/50 bg-white p-4">
            <View className="flex-row items-center">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#CBD9E6]/40">
                    <Icon
                        size={
                            17
                        }
                        color="#587C8D"
                    />
                </View>

                <Text className="ml-3 text-xl font-black text-[#2F416D]">
                    {value}
                </Text>
            </View>

            <Text className="mt-2 text-[10px] font-semibold text-[#64748B]">
                {label}
            </Text>
        </View>
    );
}

// =====================================================
// PROVIDER ITEM
// =====================================================

function ProviderItem({
    selected,
    name,
    role,
    avatar,
    initials,
    count,
    onPress,
    onRemove,
}: any) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`mt-1 flex-row items-center rounded-xl border px-3 py-2.5 ${
                selected
                    ? "border-[#2F416D] bg-[#CBD9E6]/20"
                    : "border-transparent bg-white"
            }`}
        >
            {/* AVATAR */}

            <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#CBD9E6]/50 bg-[#F5EFEB]">
                {avatar ? (
                    <Image
                        source={{
                            uri:
                                avatar,
                        }}
                        className="h-full w-full"
                        resizeMode="cover"
                    />
                ) : (
                    <Text className="text-xs font-black text-[#587C8D]">
                        {initials ??
                            "ALL"}
                    </Text>
                )}
            </View>

            {/* INFO */}

            <View className="ml-3 flex-1">
                <Text
                    numberOfLines={
                        1
                    }
                    className="text-xs font-bold text-[#172033]"
                >
                    {name}
                </Text>

                <Text
                    numberOfLines={
                        1
                    }
                    className="mt-0.5 text-[9px] text-[#587C8D]"
                >
                    {role}
                </Text>
            </View>

            {/* COUNT */}

            <View className="rounded-full bg-[#F5EFEB] px-2 py-1">
                <Text className="text-[9px] font-bold text-[#587C8D]">
                    {count}
                </Text>
            </View>

            {/* ACTION */}

            {onRemove ? (
                <Pressable
                    onPress={
                        onRemove
                    }
                    hitSlop={
                        8
                    }
                    className="ml-2 h-8 w-8 items-center justify-center rounded-lg bg-red-50"
                >
                    <Trash2
                        size={
                            14
                        }
                        color="#EF4444"
                    />
                </Pressable>
            ) : (
                <ChevronRight
                    size={
                        16
                    }
                    color="#CBD5E1"
                />
            )}
        </Pressable>
    );
}

// =====================================================
// FAVORITE SERVICE CARD
// =====================================================

function FavoriteServiceCard({
    service,
    showProvider,
    onRemove,
    onOpen,
}: {
    service:
        DisplayedService;

    showProvider:
        boolean;

    onRemove:
        () => void;

    onOpen:
        () => void;
}) {
    return (
        <View className="mb-3 overflow-hidden rounded-2xl border border-[#CBD9E6]/40 bg-white">
            <View className="flex-row p-3">
                {/* ================================= */}
                {/* IMAGE */}
                {/* ================================= */}

                <View className="h-24 w-24 overflow-hidden rounded-xl bg-[#F5EFEB]">
                    {service.image ? (
                        <Image
                            source={{
                                uri:
                                    service.image,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <View className="flex-1 items-center justify-center">
                            <Tag
                                size={
                                    25
                                }
                                color="#94A3B8"
                            />
                        </View>
                    )}
                </View>

                {/* ================================= */}
                {/* INFO */}
                {/* ================================= */}

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center">
                        <View className="max-w-[65%] rounded-md bg-[#587C8D] px-2 py-1">
                            <Text
                                numberOfLines={
                                    1
                                }
                                className="text-[8px] font-bold uppercase text-white"
                            >
                                {
                                    service.type
                                }
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onRemove
                            }
                            hitSlop={
                                8
                            }
                            className="ml-auto h-8 w-8 items-center justify-center rounded-lg bg-red-50"
                        >
                            <Trash2
                                size={
                                    15
                                }
                                color="#EF4444"
                            />
                        </Pressable>
                    </View>

                    <Text
                        numberOfLines={
                            2
                        }
                        className="mt-2 text-[14px] font-black leading-5 text-[#172033]"
                    >
                        {
                            service.title
                        }
                    </Text>

                    {showProvider && (
                        <View className="mt-1 flex-row items-center">
                            <Store
                                size={
                                    12
                                }
                                color="#587C8D"
                            />

                            <Text
                                numberOfLines={
                                    1
                                }
                                className="ml-1 flex-1 text-[10px] font-semibold text-[#587C8D]"
                            >
                                {
                                    service.providerName
                                }
                            </Text>
                        </View>
                    )}

                    <Text
                        numberOfLines={
                            2
                        }
                        className="mt-2 text-[10px] leading-4 text-[#64748B]"
                    >
                        {
                            service.desc
                        }
                    </Text>
                </View>
            </View>

            {/* ================================= */}
            {/* PRICE */}
            {/* ================================= */}

            <View className="border-t border-slate-100 px-3 py-3">
                <View className="flex-row items-center justify-between">
                    <Text className="text-[10px] font-semibold text-[#64748B]">
                        {service.packageCount ??
                            0}{" "}
                        gói dịch vụ
                    </Text>

                    {!!service.minPrice && (
                        <Text className="text-[13px] font-black text-red-500">
                            Từ{" "}
                            {Number(
                                service.minPrice,
                            ).toLocaleString(
                                "vi-VN",
                            )}
                            đ
                        </Text>
                    )}
                </View>

                {/* ================================= */}
                {/* BOOK */}
                {/* ================================= */}

                <Pressable
                    onPress={
                        onOpen
                    }
                    className="mt-3 h-11 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                >
                    <CalendarCheck
                        size={
                            17
                        }
                        color="#FFFFFF"
                    />

                    <Text className="ml-2 text-xs font-bold text-white">
                        Đặt dịch vụ ngay
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}