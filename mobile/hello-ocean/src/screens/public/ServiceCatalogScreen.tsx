import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import React, {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Pressable,
    Text,
    View,
} from "react-native";

import PublicLayout from "../../layouts/PublicLayout";
import type {
    PublicStackParamList,
} from "../../navigation/types";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "ServiceCatalog"
>;

type ServiceCategory = {
    categoryId: number;
    name: string;
    description: string;
    icon:
    | "sparkles-outline"
    | "construct-outline"
    | "home-outline"
    | "shirt-outline"
    | "cut-outline"
    | "medical-outline"
    | "car-outline"
    | "leaf-outline"
    | "paw-outline";
};

type ServicePage = {
    id: number;
    items: ServiceCategory[];
};

const ITEMS_PER_PAGE = 3;

const SCREEN_WIDTH =
    Dimensions.get("window").width;

const PAGE_HORIZONTAL_PADDING = 16;

const PAGE_WIDTH =
    SCREEN_WIDTH -
    PAGE_HORIZONTAL_PADDING * 2;

const COLORS = {
    navy: "#2F416D",
    teal: "#447C7D",
    sky: "#CBD9E6",
    beige: "#F5F1E8",
    white: "#FFFFFF",
};

const mockServiceCategories: ServiceCategory[] = [
    {
        categoryId: 1,
        name: "Dọn dẹp nhà cửa",
        description:
            "Dịch vụ vệ sinh nhà ở, căn hộ và văn phòng nhanh chóng, chuyên nghiệp.",
        icon: "home-outline",
    },
    {
        categoryId: 2,
        name: "Sửa chữa tại nhà",
        description:
            "Hỗ trợ sửa chữa điện, nước và thiết bị gia đình ngay tại nhà.",
        icon: "construct-outline",
    },
    {
        categoryId: 3,
        name: "Giặt ủi",
        description:
            "Giặt sấy, làm sạch quần áo và giao nhận tận nơi tiện lợi.",
        icon: "shirt-outline",
    },
    {
        categoryId: 4,
        name: "Làm đẹp",
        description:
            "Trang điểm, làm tóc, chăm sóc móng và làm đẹp tại nhà.",
        icon: "sparkles-outline",
    },
    {
        categoryId: 5,
        name: "Chăm sóc sức khỏe",
        description:
            "Dịch vụ chăm sóc người cao tuổi, trẻ nhỏ và sức khỏe tại nhà.",
        icon: "medical-outline",
    },
    {
        categoryId: 6,
        name: "Chăm sóc thú cưng",
        description:
            "Tắm, vệ sinh, cắt tỉa và chăm sóc thú cưng tận nơi.",
        icon: "paw-outline",
    },
    {
        categoryId: 7,
        name: "Chăm sóc xe",
        description:
            "Rửa xe, vệ sinh nội thất và chăm sóc phương tiện tại nhà.",
        icon: "car-outline",
    },
    {
        categoryId: 8,
        name: "Chăm sóc sân vườn",
        description:
            "Cắt cỏ, chăm cây và làm sạch không gian sân vườn.",
        icon: "leaf-outline",
    },
    {
        categoryId: 9,
        name: "Cắt tóc tại nhà",
        description:
            "Dịch vụ cắt tóc cho người lớn và trẻ em ngay tại nhà.",
        icon: "cut-outline",
    },
];

export default function ServiceCatalogScreen({
    navigation,
}: Props) {
    const flatListRef =
        useRef<FlatList<ServicePage>>(null);

    const [currentPage, setCurrentPage] =
        useState(0);

    const [services, setServices] =
        useState<ServiceCategory[]>([]);

    const [loading, setLoading] =
        useState(true);

    useEffect(() => {
        setLoading(true);

        const timeoutId = setTimeout(() => {
            setServices(
                mockServiceCategories,
            );

            setLoading(false);
        }, 500);

        return () => {
            clearTimeout(timeoutId);
        };
    }, []);

    const pages = useMemo(() => {
        const result: ServicePage[] = [];

        for (
            let index = 0;
            index < services.length;
            index += ITEMS_PER_PAGE
        ) {
            result.push({
                id:
                    index /
                    ITEMS_PER_PAGE,
                items: services.slice(
                    index,
                    index +
                    ITEMS_PER_PAGE,
                ),
            });
        }

        return result;
    }, [services]);

    const totalPages = pages.length;

    const scrollToPage = (
        pageIndex: number,
    ) => {
        if (
            pageIndex < 0 ||
            pageIndex >= totalPages
        ) {
            return;
        }

        flatListRef.current?.scrollToIndex({
            index: pageIndex,
            animated: true,
        });

        setCurrentPage(pageIndex);
    };

    const handlePrevious = () => {
        scrollToPage(
            Math.max(
                0,
                currentPage - 1,
            ),
        );
    };

    const handleNext = () => {
        scrollToPage(
            Math.min(
                totalPages - 1,
                currentPage + 1,
            ),
        );
    };

    const handleMomentumScrollEnd = (
        event: NativeSyntheticEvent<NativeScrollEvent>,
    ) => {
        const offsetX =
            event.nativeEvent.contentOffset.x;

        const nextPage = Math.round(
            offsetX / PAGE_WIDTH,
        );

        setCurrentPage(nextPage);
    };

    const handleCategoryPress = (
        category: ServiceCategory,
    ) => {
        navigation.navigate("Search", {
            categoryId:
                category.categoryId,
            categoryName:
                category.name,
        });
    };

    const handleGoHome = () => {
        navigation.navigate("Home");
    };

    return (
        <PublicLayout
            navigation={navigation}
            showHeader={false}
            showFooter={false}
            contentContainerClassName="flex-grow"
        >
            <View className="mt-10 flex-1 overflow-hidden bg-[#F5F1E8]">
                <View className="absolute -left-44 top-48 h-[380px] w-[380px] rounded-full bg-[#CBD9E6]/25" />

                <View className="absolute -right-40 top-[430px] h-[340px] w-[340px] rounded-full bg-[#447C7D]/10" />

                <View className="flex-1 px-4 pb-8">
                    <View className="flex-row items-center pt-3">
                        <Pressable
                            onPress={
                                handleGoHome
                            }
                            className="h-10 flex-row items-center rounded-full px-1 active:opacity-60"
                        >
                            <Ionicons
                                name="arrow-back"
                                size={22}
                                color={
                                    COLORS.navy
                                }
                            />

                            <Text className="ml-1.5 text-[13px] font-bold text-[#2F416D]">
                                Trang chủ
                            </Text>
                        </Pressable>
                    </View>

                    <View className="items-center pt-1">
                        <Image
                            source={require("../../assets/images/logo.png")}
                            className="h-[96px] w-[96px]"
                            resizeMode="contain"
                        />
                    </View>

                    <View className="items-center px-3 pb-7 pt-3">

                        <Text className="mt-4 text-center text-[30px] font-black leading-[38px] tracking-tight text-[#2F416D]">
                            Mọi dịch vụ bạn cần,
                        </Text>

                        <Text className="text-center text-[30px] font-black leading-[38px] tracking-tight text-[#447C7D]">
                            phục vụ tận nhà ngay
                        </Text>

                        <Text className="mt-4 max-w-[340px] text-center text-[13px] font-medium leading-6 text-[#447C7D]/75">
                            Đặt lịch nhanh chóng,
                            minh bạch và an toàn.
                            Đội ngũ chuyên gia lành
                            nghề luôn sẵn sàng hỗ
                            trợ cuộc sống của bạn
                            tiện nghi hơn.
                        </Text>
                    </View>

                    <View className="flex-1">
                        <View className="mb-5 items-center">
                            <Text className="text-[11px] font-semibold tracking-wider text-[#447C7D]/55">
                                Khám phá ngay
                            </Text>

                            <Text className="mt-1 text-[25px] font-black tracking-tight text-[#2F416D]">
                                Danh mục dịch vụ
                            </Text>

                            <View className="mt-4 flex-row items-center">
                                <View className="h-[1px] w-16 bg-[#447C7D]/35" />

                                <Text className="mx-2 text-[11px] text-[#447C7D]">
                                    ✦
                                </Text>

                                <View className="h-[1px] w-16 bg-[#447C7D]/35" />
                            </View>
                        </View>

                        {loading ? (
                            <View className="flex-1 items-center justify-center pb-16">
                                <ActivityIndicator
                                    size="large"
                                    color={
                                        COLORS.teal
                                    }
                                />

                                <Text className="mt-3 text-sm font-semibold text-[#447C7D]/70">
                                    Đang tải danh mục dịch vụ...
                                </Text>
                            </View>
                        ) : pages.length ===
                            0 ? (
                            <View className="flex-1 items-center justify-center pb-16">
                                <Ionicons
                                    name="grid-outline"
                                    size={38}
                                    color={
                                        COLORS.sky
                                    }
                                />

                                <Text className="mt-4 text-sm font-bold text-[#2F416D]/70">
                                    Chưa có danh mục dịch vụ
                                </Text>
                            </View>
                        ) : (
                            <View className="flex-1">
                                <View className="relative">
                                    <FlatList
                                        ref={
                                            flatListRef
                                        }
                                        horizontal
                                        pagingEnabled
                                        data={
                                            pages
                                        }
                                        keyExtractor={(
                                            item,
                                        ) =>
                                            item.id.toString()
                                        }
                                        showsHorizontalScrollIndicator={
                                            false
                                        }
                                        bounces={
                                            false
                                        }
                                        snapToInterval={
                                            PAGE_WIDTH
                                        }
                                        snapToAlignment="start"
                                        decelerationRate="fast"
                                        onMomentumScrollEnd={
                                            handleMomentumScrollEnd
                                        }
                                        getItemLayout={(
                                            _,
                                            index,
                                        ) => ({
                                            length: PAGE_WIDTH,
                                            offset:
                                                PAGE_WIDTH *
                                                index,
                                            index,
                                        })}
                                        onScrollToIndexFailed={(
                                            info,
                                        ) => {
                                            flatListRef.current?.scrollToOffset(
                                                {
                                                    offset:
                                                        info.index *
                                                        PAGE_WIDTH,
                                                    animated:
                                                        true,
                                                },
                                            );
                                        }}
                                        renderItem={({
                                            item,
                                        }) => (
                                            <View
                                                style={{
                                                    width: PAGE_WIDTH,
                                                }}
                                                className="gap-2 px-1 py-2"
                                            >
                                                {item.items.map(
                                                    (
                                                        service,
                                                    ) => (
                                                        <ServiceCategoryCard
                                                            key={
                                                                service.categoryId
                                                            }
                                                            service={
                                                                service
                                                            }
                                                            onPress={() =>
                                                                handleCategoryPress(
                                                                    service,
                                                                )
                                                            }
                                                        />
                                                    ),
                                                )}
                                            </View>
                                        )}
                                    />

                                    {currentPage >
                                        0 ? (
                                        <Pressable
                                            onPress={
                                                handlePrevious
                                            }
                                            className="absolute -left-1 top-1/2 z-10 h-11 w-11 -translate-y-5 items-center justify-center rounded-full border border-[#CBD9E6]/70 bg-white shadow-sm active:opacity-70"
                                        >
                                            <Ionicons
                                                name="chevron-back"
                                                size={
                                                    22
                                                }
                                                color={
                                                    COLORS.navy
                                                }
                                            />
                                        </Pressable>
                                    ) : null}

                                    {currentPage <
                                        totalPages -
                                        1 ? (
                                        <Pressable
                                            onPress={
                                                handleNext
                                            }
                                            className="absolute -right-1 top-1/2 z-10 h-11 w-11 -translate-y-5 items-center justify-center rounded-full border border-[#CBD9E6]/70 bg-white shadow-sm active:opacity-70"
                                        >
                                            <Ionicons
                                                name="chevron-forward"
                                                size={
                                                    22
                                                }
                                                color={
                                                    COLORS.navy
                                                }
                                            />
                                        </Pressable>
                                    ) : null}
                                </View>

                                <View className="mt-5 flex-row justify-center gap-2">
                                    {pages.map(
                                        (
                                            page,
                                            index,
                                        ) => (
                                            <Pressable
                                                key={
                                                    page.id
                                                }
                                                hitSlop={
                                                    8
                                                }
                                                onPress={() =>
                                                    scrollToPage(
                                                        index,
                                                    )
                                                }
                                                className={`h-2 rounded-full ${currentPage ===
                                                    index
                                                    ? "w-7 bg-[#447C7D]"
                                                    : "w-2 bg-[#CBD9E6]"
                                                    }`}
                                            />
                                        ),
                                    )}
                                </View>

                                <Text className="mt-3 text-center text-[11px] font-medium text-[#447C7D]/55">
                                    Vuốt sang trái hoặc
                                    phải để xem thêm
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        </PublicLayout>
    );
}

type ServiceCategoryCardProps = {
    service: ServiceCategory;
    onPress: () => void;
};

function ServiceCategoryCard({
    service,
    onPress,
}: ServiceCategoryCardProps) {
    return (
        <Pressable
            onPress={onPress}
            className="min-h-[145px] overflow-hidden rounded-[28px] border border-[#CBD9E6]/70 bg-white/90 px-6 py-5 shadow-sm active:scale-[0.98] active:opacity-90"
        >
            <View className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#CBD9E6]/20" />

            <View className="flex-row items-center">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#CBD9E6]/30">
                    <Ionicons
                        name={service.icon}
                        size={24}
                        color={
                            COLORS.teal
                        }
                    />
                </View>

                <View className="ml-4 flex-1">
                    <Text
                        numberOfLines={2}
                        className="text-[17px] font-black leading-6 tracking-tight text-[#2F416D]"
                    >
                        {service.name}
                    </Text>

                    <View className="mt-1.5 h-[2px] w-9 rounded-full bg-[#447C7D]/50" />
                </View>

                <Ionicons
                    name="arrow-forward"
                    size={20}
                    color={COLORS.teal}
                />
            </View>

            <Text
                numberOfLines={3}
                className="mt-4 text-[12px] font-medium leading-5 text-[#447C7D]/80"
            >
                {service.description ||
                    "Thông tin mô tả dịch vụ đang được cập nhật."}
            </Text>
        </Pressable>
    );
}
