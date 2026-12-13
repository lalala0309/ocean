import {
    Briefcase,
    CheckCircle2,
    ChevronUp,
    Compass,
    MapPin,
    Maximize2,
    Minimize2,
    Search,
    Star,
    UserRound,
} from "lucide-react-native";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Animated,
    Dimensions,
    Image,
    PanResponder,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import ServiceCard from "../ServiceCard";

// =====================================================
// CONSTANT
// =====================================================

const SCREEN_HEIGHT =
    Dimensions.get(
        "window",
    ).height;

const COLLAPSED_HEIGHT =
    72;

const DEFAULT_AVATAR =
    process.env.EXPO_PUBLIC_DEFAULT_AVATAR_URL?.trim() || "";

// =====================================================
// PROPS
// =====================================================

type Props = {
    availableHeight?: number;
    totalProviders?: number;
    totalServices?: number;
    hasMoreProviders?: boolean;
    hasMoreServices?: boolean;
    loadingMore?: Record<"providers" | "services", boolean>;
    pageErrors?: Record<"providers" | "services", string>;
    pagingExpired?: boolean;
    onLoadMore?: (type: "providers" | "services") => void;
    hasSearched: boolean;
    isSearching: boolean;

    providers?: any[];
    services?: any[];

    selectedItem?: any;

    radiusKm:
    | string
    | number;

    priceRange: string;

    onSelectCard?: (
        item: any,
    ) => void;

    onServicePress?: (
        service: any,
    ) => void;
};

// =====================================================
// COMPONENT
// =====================================================

export default function UserServiceSheet({
    availableHeight = 0,
    totalProviders,
    totalServices,
    hasMoreProviders = false,
    hasMoreServices = false,
    loadingMore,
    pageErrors,
    pagingExpired = false,
    onLoadMore,
    hasSearched,
    isSearching,

    providers = [],
    services = [],

    selectedItem,

    radiusKm,
    priceRange,

    onSelectCard,
    onServicePress,
}: Props) {
    const limit = Math.max(COLLAPSED_HEIGHT, availableHeight || SCREEN_HEIGHT);
    const HALF_HEIGHT = Math.max(COLLAPSED_HEIGHT, Math.min(SCREEN_HEIGHT * 0.46, limit));
    const EXPANDED_HEIGHT = Math.max(HALF_HEIGHT, Math.min(SCREEN_HEIGHT * 0.78, limit));
    const FULL_HEIGHT = limit;

    const [
        activeTab,
        setActiveTab,
    ] =
        useState<
            "providers" |
            "services"
        >(
            "providers",
        );

    const [
        fullscreen,
        setFullscreen,
    ] =
        useState(false);

    const sheetHeight =
        useRef(
            new Animated.Value(
                COLLAPSED_HEIGHT,
            ),
        ).current;

    const currentHeight =
        useRef(
            COLLAPSED_HEIGHT,
        );

    const dragStart =
        useRef(
            COLLAPSED_HEIGHT,
        );

    // =================================================
    // HEIGHT LISTENER
    // =================================================

    useEffect(() => {
        const id =
            sheetHeight.addListener(
                ({
                    value,
                }) => {
                    currentHeight.current =
                        value;
                },
            );

        return () =>
            sheetHeight.removeListener(
                id,
            );
    }, [
        sheetHeight,
    ]);

    // =================================================
    // SEARCH RESULT -> HALF
    // =================================================

    useEffect(() => {
        if (!hasSearched && !isSearching) {
            setFullscreen(false);
            Animated.spring(sheetHeight, { toValue: COLLAPSED_HEIGHT, useNativeDriver: false }).start();
            return;
        }
        if (
            hasSearched &&
            !isSearching
        ) {
            setFullscreen(
                false,
            );

            Animated.spring(
                sheetHeight,
                {
                    toValue:
                        HALF_HEIGHT,

                    useNativeDriver:
                        false,
                },
            ).start();

            if (
                providers.length >
                0
            ) {
                setActiveTab(
                    "providers",
                );
            } else if (
                services.length >
                0
            ) {
                setActiveTab(
                    "services",
                );
            }
        }
    }, [
        hasSearched,
        isSearching,
        sheetHeight,
    ]);

    // =================================================
    // SEARCHING
    // =================================================

    useEffect(() => {
        if (
            !isSearching
        ) {
            return;
        }

        setFullscreen(
            false,
        );

        Animated.spring(
            sheetHeight,
            {
                toValue:
                    COLLAPSED_HEIGHT,

                useNativeDriver:
                    false,
            },
        ).start();
    }, [
        isSearching,
        sheetHeight,
    ]);

    // =================================================
    // SNAP
    // =================================================

    const snapTo =
        (
            value: number,
        ) => {
            Animated.spring(
                sheetHeight,
                {
                    toValue:
                        value,

                    useNativeDriver:
                        false,

                    damping:
                        20,

                    stiffness:
                        180,
                },
            ).start();
        };

    // =================================================
    // DRAG
    // =================================================

    const dragState = useRef({ fullscreen, hasSearched, HALF_HEIGHT, EXPANDED_HEIGHT });
    dragState.current = { fullscreen, hasSearched, HALF_HEIGHT, EXPANDED_HEIGHT };
    useEffect(() => {
        if (currentHeight.current > limit) sheetHeight.setValue(limit);
    }, [limit, sheetHeight]);
    const panResponder =
        useRef(
            PanResponder.create(
                {
                    onStartShouldSetPanResponder: () => false,

                    onMoveShouldSetPanResponder:
                        (
                            _,
                            gesture,
                        ) =>
                            !dragState.current.fullscreen &&
                            dragState.current.hasSearched &&
                            Math.abs(
                                gesture.dy,
                            ) >
                            3,

                    onPanResponderGrant:
                        () => {
                            sheetHeight.stopAnimation();
                            dragStart.current =
                                currentHeight.current;
                        },

                    onPanResponderMove:
                        (
                            _,
                            gesture,
                        ) => {
                            if (
                                dragState.current.fullscreen
                            ) {
                                return;
                            }

                            const next =
                                dragStart.current -
                                gesture.dy;

                            sheetHeight.setValue(
                                Math.max(
                                    COLLAPSED_HEIGHT,
                                    Math.min(
                                        dragState.current.EXPANDED_HEIGHT,
                                        next,
                                    ),
                                ),
                            );
                        },

                    onPanResponderRelease:
                        () => {
                            const value =
                                currentHeight.current;

                            const snaps =
                                [
                                    COLLAPSED_HEIGHT,

                                    ...(dragState.current.hasSearched
                                        ? [
                                            dragState.current.HALF_HEIGHT,
                                            dragState.current.EXPANDED_HEIGHT,
                                        ]
                                        : []),
                                ];

                            const nearest =
                                snaps.reduce(
                                    (
                                        best,
                                        snap,
                                    ) =>
                                        Math.abs(
                                            value -
                                            snap,
                                        ) <
                                            Math.abs(
                                                value -
                                                best,
                                            )
                                            ? snap
                                            : best,
                                    snaps[0],
                                );

                            snapTo(
                                nearest,
                            );
                        },
                },
            ),
        ).current;

    // =================================================
    // TOGGLE
    // =================================================

    const toggleSheet =
        () => {
            if (
                !hasSearched
            ) {
                return;
            }

            const value =
                currentHeight.current;

            if (
                value <
                HALF_HEIGHT -
                30
            ) {
                snapTo(
                    HALF_HEIGHT,
                );
            } else if (
                value <
                EXPANDED_HEIGHT -
                30
            ) {
                snapTo(
                    EXPANDED_HEIGHT,
                );
            } else {
                snapTo(
                    COLLAPSED_HEIGHT,
                );
            }
        };

    // =================================================
    // FULLSCREEN
    // =================================================

    const openFullscreen =
        () => {
            setFullscreen(
                true,
            );

            snapTo(
                FULL_HEIGHT,
            );
        };

    const closeFullscreen =
        () => {
            setFullscreen(
                false,
            );

            snapTo(
                HALF_HEIGHT,
            );
        };

    // =================================================
    // PRICE LABEL
    // =================================================

    const priceLabel = ({ under_200k: "Dưới 200k", "200k_500k": "200k – 500k", "500k_1m": "500k – 1tr", from_1m: "Từ 1tr" } as Record<string, string>)[priceRange] || "Mọi giá";

    const renderPaging = (type: "providers" | "services") => {
        const hasMore = type === "providers" ? hasMoreProviders : hasMoreServices;
        const busy = !!loadingMore?.[type];
        const error = pageErrors?.[type];
        return (
            <View className="mt-2 items-center">
                {pagingExpired ? (
                    <Text className="px-3 py-2 text-center text-[11px] text-red-500">Phiên tìm kiếm đã hết hạn. Vui lòng tìm lại.</Text>
                ) : (
                    <>
                        {!!error && <Text className="px-3 py-2 text-center text-[11px] text-red-500">{error}</Text>}
                        {hasMore && onLoadMore && (
                            <Pressable disabled={busy} onPress={() => onLoadMore(type)}
                                className="w-full flex-row items-center justify-center rounded-xl border border-[#CBD9E6] bg-white py-3 disabled:opacity-50">
                                {busy && <ActivityIndicator size="small" color="#587C8D" />}
                                <Text className="ml-1 text-[11px] font-semibold text-[#587C8D]">
                                    {busy ? "Đang tải..." : error ? "Thử lại" : "Tải thêm kết quả"}
                                </Text>
                            </Pressable>
                        )}
                    </>
                )}
            </View>
        );
    };

    return (
        <Animated.View
            style={{
                height:
                    sheetHeight,
                zIndex: 20,
                elevation: 20,
            }}
            className="absolute bottom-0 left-0 right-0 overflow-hidden rounded-t-[26px] border-t border-[#CBD9E6] bg-white shadow-2xl"
        >
            {/* ================================= */}
            {/* DRAG HEADER */}
            {/* ================================= */}

            <View
                {...panResponder.panHandlers}
                className="border-b border-slate-100 bg-white px-3 pb-2 pt-2"
            >
                <View className="flex-row items-center">
                    <Pressable
                        onPress={
                            toggleSheet
                        }
                        className="flex-1 items-center"
                    >
                        {!fullscreen && (
                            <View className="mb-1 h-1 w-10 rounded-full bg-slate-300" />
                        )}

                        <View className="flex-row items-center">
                            <ChevronUp
                                size={
                                    13
                                }
                                color="#587C8D"
                            />

                            <Text className="ml-1 text-[11px] font-semibold text-[#587C8D]">
                                {isSearching
                                    ? "Đang quét..."
                                    : fullscreen
                                        ? "Toàn màn hình"
                                        : "Xem kết quả"}
                            </Text>
                        </View>
                    </Pressable>

                    <Pressable
                        onPress={
                            fullscreen
                                ? closeFullscreen
                                : openFullscreen
                        }
                        className="h-8 w-8 items-center justify-center rounded-lg active:bg-slate-100"
                    >
                        {fullscreen ? (
                            <Minimize2
                                size={
                                    16
                                }
                                color="#587C8D"
                            />
                        ) : (
                            <Maximize2
                                size={
                                    16
                                }
                                color="#587C8D"
                            />
                        )}
                    </Pressable>
                </View>
            </View>

            {/* ================================= */}
            {/* TABS */}
            {/* ================================= */}

            <View className="flex-row items-center border-b border-[#CBD9E6] bg-[#F5EFEB]/40 px-3 py-2">
                <Pressable
                    onPress={() =>
                        setActiveTab(
                            "providers",
                        )
                    }
                    className={`flex-row items-center rounded-xl px-3 py-2 ${activeTab ===
                            "providers"
                            ? "bg-[#2F416D]"
                            : "border border-[#CBD9E6] bg-white"
                        }`}
                >
                    <UserRound
                        size={
                            13
                        }
                        color={
                            activeTab ===
                                "providers"
                                ? "#FFFFFF"
                                : "#587C8D"
                        }
                    />

                    <Text
                        className={`ml-1.5 text-[11px] font-semibold ${activeTab ===
                                "providers"
                                ? "text-white"
                                : "text-[#587C8D]"
                            }`}
                    >
                        Nhà cung cấp (
                        {
                            totalProviders ?? providers.length
                        }
                        )
                    </Text>
                </Pressable>

                <Pressable
                    onPress={() =>
                        setActiveTab(
                            "services",
                        )
                    }
                    className={`ml-2 flex-row items-center rounded-xl px-3 py-2 ${activeTab ===
                            "services"
                            ? "bg-[#2F416D]"
                            : "border border-[#CBD9E6] bg-white"
                        }`}
                >
                    <Briefcase
                        size={
                            13
                        }
                        color={
                            activeTab ===
                                "services"
                                ? "#FFFFFF"
                                : "#587C8D"
                        }
                    />

                    <Text
                        className={`ml-1.5 text-[11px] font-semibold ${activeTab ===
                                "services"
                                ? "text-white"
                                : "text-[#587C8D]"
                            }`}
                    >
                        Dịch vụ (
                        {
                            totalServices ?? services.length
                        }
                        )
                    </Text>
                </Pressable>

                <View className="ml-auto rounded-lg border border-[#CBD9E6] bg-white px-2 py-1.5">
                    <Text className="text-[9px] font-semibold text-[#587C8D]">
                        {radiusKm}
                        km ·{" "}
                        {
                            priceLabel
                        }
                    </Text>
                </View>
            </View>

            {/* ================================= */}
            {/* CONTENT */}
            {/* ================================= */}

            <View className="flex-1 bg-[#F8FAFC]">
                {isSearching ? (
                    <LoadingState />
                ) : !hasSearched ? (
                    <StartState />
                ) : activeTab ===
                    "providers" ? (
                    providers.length === 0 && !hasMoreProviders && !pagingExpired ? (
                        <EmptyState />
                    ) : (
                        <ScrollView
                            showsVerticalScrollIndicator={
                                false
                            }
                            contentContainerStyle={{
                                padding:
                                    12,

                                paddingBottom:
                                    35,
                            }}
                        >
                            {providers.map(
                                (
                                    provider,
                                ) => (
                                    <ProviderCard
                                        key={
                                            provider.providerId ??
                                            provider.id
                                        }
                                        provider={
                                            provider
                                        }
                                        selected={
                                            selectedItem?.providerId ===
                                            provider.providerId ||
                                            selectedItem?.id ===
                                            provider.id
                                        }
                                        onPress={() =>
                                            onSelectCard?.(
                                                provider,
                                            )
                                        }
                                    />
                                ),
                            )}
                            {renderPaging("providers")}
                        </ScrollView>
                    )
                ) : services.length === 0 && !hasMoreServices && !pagingExpired ? (
                    <EmptyState message="Chưa có dịch vụ phù hợp với bộ lọc." />
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 12,
                            paddingBottom: 35,
                        }}
                    >
                        <View className="flex-row flex-wrap justify-between">
                            {services.map((service) => (
                                <View
                                    key={`${service.providerId}-${service.serviceId}`}
                                    className="mb-2.5 w-[48.5%]"
                                >
                                    <ServiceCard
                                        item={service}
                                        fullWidth
                                        showMapDetails
                                        onPress={() =>
                                            onServicePress?.(service)
                                        }
                                        onBookNow={() =>
                                            onServicePress?.(service)
                                        }
                                    />
                                </View>
                            ))}
                        </View>
                        {renderPaging("services")}
                    </ScrollView>
                )}
            </View>
        </Animated.View>
    );
}

// =====================================================
// PROVIDER CARD
// =====================================================

function ProviderCard({
    provider,
    selected,
    onPress,
}: any) {
    const price =
        Number(
            provider.priceMin ??
            provider.minPrice ??
            0,
        );

    const rating =
        Number(
            provider.rating ??
            provider.ratingAvg ??
            0,
        );

    const providerType = String(provider.providerType ?? "").toUpperCase();
    const providerTypeLabel = providerType === "INDIVIDUAL"
        ? "Nhà cung cấp cá nhân"
        : providerType === "ORGANIZATION"
            ? "Nhà cung cấp tập thể"
            : "Nhà cung cấp";
    const serviceCount = Number(provider.serviceCount ?? provider.services?.length ?? 0);

    const rawDistance = provider.routeDistanceKm;
    const distance = rawDistance != null && rawDistance !== "" && Number.isFinite(Number(rawDistance)) && Number(rawDistance) >= 0 ? Number(rawDistance) : null;

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`mb-3 rounded-2xl border bg-white p-4 ${selected
                    ? "border-[#2F416D]"
                    : "border-[#E2E8F0]"
                }`}
        >
            <View className="flex-row">
                <Image
                    source={{
                        uri:
                            provider.avatar ||
                            provider.avatarUrl ||
                            DEFAULT_AVATAR,
                    }}
                    className="h-12 w-12 rounded-full border border-[#CBD9E6]"
                />

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center">
                        <Text
                            numberOfLines={
                                1
                            }
                            className="flex-1 text-[13px] font-semibold text-[#2F416D]"
                        >
                            {provider.name ||
                                provider.shopName ||
                                "Nhà cung cấp"}
                        </Text>

                        {provider.verified && (
                            <CheckCircle2
                                size={
                                    13
                                }
                                color="#10B981"
                            />
                        )}
                    </View>

                    <Text className="mt-0.5 text-[10px] text-[#64748B]">
                        {providerTypeLabel}
                    </Text>

                    <View className="mt-0.5 flex-row items-center">
                        <View
                            className={`mr-1.5 h-[7px] w-[7px] rounded-full ${provider.isOpen
                                    ? "bg-[#22C55E]"
                                    : "bg-[#94A3B8]"
                                }`}
                        />

                        <Text
                            className={`text-[10px] font-medium ${provider.isOpen
                                    ? "text-[#16A34A]"
                                    : "text-[#94A3B8]"
                                }`}
                        >
                            {provider.isOpen === true
                                ? "Đang mở cửa"
                                : provider.isOpen === false
                                    ? "Đang đóng cửa"
                                    : "Chưa rõ giờ mở cửa"}
                        </Text>
                    </View>

                    <View className="mt-1 flex-row items-center">
                        <MapPin
                            size={
                                10
                            }
                            color="#587C8D"
                        />

                        <Text
                            numberOfLines={
                                1
                            }
                            className="ml-1 flex-1 text-[10px] text-[#587C8D]"
                        >
                            {provider.address ||
                                "Nhà cung cấp dịch vụ"}
                        </Text>
                    </View>
                </View>
            </View>

            <View className="mt-2">
                <Text className="text-[10px] text-[#64748B]">
                    {Number.isFinite(serviceCount) && serviceCount >= 0
                        ? `${serviceCount.toLocaleString("vi-VN")} dịch vụ`
                        : "Chưa rõ số dịch vụ"}
                </Text>
            </View>

            <View className="mt-2 flex-row flex-wrap items-center border-t border-slate-100 pt-2">
                <Text className="text-[10px] text-[#64748B]">
                    {distance === null ? "Chưa xác định đường đi" : `Cách ${distance.toFixed(2)} km đường đi`}
                </Text>

                <View className="ml-auto flex-row items-center">
                    <Star
                        size={
                            11
                        }
                        color="#F59E0B"
                        fill="#F59E0B"
                    />

                    <Text className="ml-1 text-[10px] font-semibold text-[#475569]">
                        {rating.toFixed(
                            1,
                        )}
                    </Text>

                    <Text className="ml-3 text-[11px] font-semibold text-[#2F416D]">
                        {Number.isFinite(price) && price > 0
                            ? `Từ ${price.toLocaleString("vi-VN")}đ`
                            : "Liên hệ"}
                    </Text>
                </View>
            </View>
        </Pressable>
    );
}

// =====================================================
// STATES
// =====================================================

function StartState() {
    return (
        <View className="flex-1 items-center justify-center px-5">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-[#F5EFEB]">
                <Compass
                    size={
                        27
                    }
                    color="#2F416D"
                />
            </View>

            <Text className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                Bắt đầu tìm kiếm dịch vụ
            </Text>

            <Text className="mt-1 text-center text-[10px] leading-4 text-[#587C8D]">
                Chọn bộ lọc và nhấn
                Tìm kiếm để tìm dịch
                vụ gần bạn.
            </Text>
        </View>
    );
}

function LoadingState() {
    return (
        <View className="flex-1 items-center justify-center">
            <Compass
                size={
                    30
                }
                color="#587C8D"
            />

            <Text className="mt-3 text-[11px] font-semibold text-[#587C8D]">
                Đang quét radar...
            </Text>
        </View>
    );
}

function EmptyState({
    message =
    "Không tìm thấy kết quả phù hợp.",
}: {
    message?: string;
}) {
    return (
        <View className="flex-1 items-center justify-center px-5">
            <Search
                size={
                    28
                }
                color="#94A3B8"
            />

            <Text className="mt-3 text-[11px] font-semibold text-[#64748B]">
                {message}
            </Text>

            <Text className="mt-1 text-[9px] text-slate-400">
                Thử mở rộng bán kính
                hoặc thay đổi bộ lọc.
            </Text>
        </View>
    );
}