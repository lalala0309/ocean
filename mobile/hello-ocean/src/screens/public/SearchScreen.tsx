import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import React, {
    useMemo,
    useState,
} from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import PublicLayout from "../../layouts/PublicLayout";
import type { PublicStackParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "Search"
>;

type Category = {
    id: number;
    name: string;
};

type Provider = {
    id: number;
    shopName: string;
    categoryId: number;
    categoryName: string;
    avatar: string;
    isOpen: boolean;
};

type Service = {
    id: number;
    providerId: number;
    categoryId: number;
    name: string;
    categoryName: string;
    image: string;
    location: string;
    rating: number;
    ratingCount: number;
    bookingCount: number;
};

const categories: Category[] = [
    {
        id: 1,
        name: "Dọn dẹp",
    },
    {
        id: 2,
        name: "Sửa chữa",
    },
    {
        id: 3,
        name: "Chăm sóc",
    },
    {
        id: 4,
        name: "Giặt ủi",
    },
    {
        id: 5,
        name: "Làm đẹp",
    },
];

const providers: Provider[] = [
    {
        id: 1,
        shopName: "Ocean Clean",
        categoryId: 1,
        categoryName: "Dọn dẹp",
        avatar:
            "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300",
        isOpen: true,
    },
    {
        id: 2,
        shopName: "Nhà Sạch 24H",
        categoryId: 1,
        categoryName: "Dọn dẹp",
        avatar:
            "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=300",
        isOpen: true,
    },
    {
        id: 3,
        shopName: "Fix Home",
        categoryId: 2,
        categoryName: "Sửa chữa",
        avatar:
            "https://images.unsplash.com/photo-1581141849291-1125c7b692b5?w=300",
        isOpen: false,
    },
    {
        id: 4,
        shopName: "Care Plus",
        categoryId: 3,
        categoryName: "Chăm sóc",
        avatar:
            "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=300",
        isOpen: true,
    },
    {
        id: 5,
        shopName: "Ocean Laundry",
        categoryId: 4,
        categoryName: "Giặt ủi",
        avatar:
            "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=300",
        isOpen: true,
    },
    {
        id: 6,
        shopName: "Beauty Home",
        categoryId: 5,
        categoryName: "Làm đẹp",
        avatar:
            "https://images.unsplash.com/photo-1560750588-73207b1ef5b8?w=300",
        isOpen: true,
    },
];

const services: Service[] = [
    {
        id: 1,
        providerId: 1,
        categoryId: 1,
        name: "Dọn dẹp nhà cửa theo giờ",
        categoryName: "Dọn dẹp",
        image:
            "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=900",
        location: "Thủ Đức, TP. Hồ Chí Minh",
        rating: 4.9,
        ratingCount: 126,
        bookingCount: 438,
    },
    {
        id: 2,
        providerId: 2,
        categoryId: 1,
        name: "Vệ sinh căn hộ chuyên sâu",
        categoryName: "Dọn dẹp",
        image:
            "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=900",
        location: "Quận 7, TP. Hồ Chí Minh",
        rating: 4.8,
        ratingCount: 89,
        bookingCount: 255,
    },
    {
        id: 3,
        providerId: 3,
        categoryId: 2,
        name: "Sửa chữa điện nước tại nhà",
        categoryName: "Sửa chữa",
        image:
            "https://images.unsplash.com/photo-1581141849291-1125c7b692b5?w=900",
        location: "Bình Thạnh, TP. Hồ Chí Minh",
        rating: 4.7,
        ratingCount: 64,
        bookingCount: 180,
    },
    {
        id: 4,
        providerId: 4,
        categoryId: 3,
        name: "Chăm sóc người cao tuổi",
        categoryName: "Chăm sóc",
        image:
            "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=900",
        location: "Quận 3, TP. Hồ Chí Minh",
        rating: 4.9,
        ratingCount: 143,
        bookingCount: 362,
    },
    {
        id: 5,
        providerId: 5,
        categoryId: 4,
        name: "Giặt sấy và giao nhận tận nơi",
        categoryName: "Giặt ủi",
        image:
            "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=900",
        location: "Gò Vấp, TP. Hồ Chí Minh",
        rating: 4.6,
        ratingCount: 75,
        bookingCount: 297,
    },
    {
        id: 6,
        providerId: 6,
        categoryId: 5,
        name: "Trang điểm và làm tóc tại nhà",
        categoryName: "Làm đẹp",
        image:
            "https://images.unsplash.com/photo-1560750588-73207b1ef5b8?w=900",
        location: "Quận 1, TP. Hồ Chí Minh",
        rating: 4.8,
        ratingCount: 101,
        bookingCount: 221,
    },
];

export default function SearchScreen({
    navigation,
}: Props) {
    const [searchInput, setSearchInput] =
        useState("");

    const [searchedKeyword, setSearchedKeyword] =
        useState("");

    const [
        selectedCategoryId,
        setSelectedCategoryId,
    ] = useState<number | null>(null);

    const [loading, setLoading] =
        useState(false);

    const filteredProviders = useMemo(() => {
        if (selectedCategoryId === null) {
            return [];
        }

        return providers.filter(
            (provider) =>
                provider.categoryId ===
                selectedCategoryId,
        );
    }, [selectedCategoryId]);

    const filteredServices = useMemo(() => {
        const normalizedKeyword =
            searchedKeyword
                .trim()
                .toLowerCase();

        return services.filter((service) => {
            const matchesCategory =
                selectedCategoryId === null ||
                service.categoryId ===
                selectedCategoryId;

            const matchesKeyword =
                !normalizedKeyword ||
                service.name
                    .toLowerCase()
                    .includes(
                        normalizedKeyword,
                    ) ||
                service.categoryName
                    .toLowerCase()
                    .includes(
                        normalizedKeyword,
                    ) ||
                service.location
                    .toLowerCase()
                    .includes(
                        normalizedKeyword,
                    );

            return (
                matchesCategory &&
                matchesKeyword
            );
        });
    }, [
        searchedKeyword,
        selectedCategoryId,
    ]);

    const shouldShowInitialState =
        !searchedKeyword &&
        selectedCategoryId === null;

    const handleSearch = () => {
        const keyword = searchInput.trim();

        if (!keyword) {
            setSearchedKeyword("");
            return;
        }

        setLoading(true);

        setTimeout(() => {
            setSearchedKeyword(keyword);
            setSelectedCategoryId(null);
            setLoading(false);
        }, 500);
    };

    const handleCategoryPress = (
        categoryId: number | null,
    ) => {
        setLoading(true);

        setTimeout(() => {
            setSelectedCategoryId(categoryId);
            setLoading(false);
        }, 350);
    };

    const handleClearSearch = () => {
        setSearchInput("");
        setSearchedKeyword("");
        setSelectedCategoryId(null);
    };

    const handleServicePress = () => {
        navigation.navigate("Login");
    };

    return (
        <PublicLayout
            navigation={navigation}
            showHeader
            showFooter={false}
            contentContainerClassName="flex-grow"
        >
            <View className="flex-1 bg-slate-50 px-4 pb-8 pt-5">
                <View className="rounded-3xl border border-sky-100 bg-white p-4 shadow-sm">
                    <View className="flex-row items-center gap-2">
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky-50">
                            <Ionicons
                                name="search-outline"
                                size={20}
                                color={
                                    colors.primary
                                }
                            />
                        </View>

                        <Text className="flex-1 text-[17px] font-black uppercase text-slate-800">
                            Tìm dịch vụ quanh bạn
                        </Text>
                    </View>

                    <View className="mt-4 flex-row gap-2">
                        <View className="h-[52px] flex-1 flex-row items-center rounded-2xl border border-slate-200 bg-white px-4">
                            <Ionicons
                                name="search-outline"
                                size={19}
                                color="#64748B"
                            />

                            <TextInput
                                value={searchInput}
                                onChangeText={
                                    setSearchInput
                                }
                                placeholder="Nhập tên dịch vụ"
                                placeholderTextColor="#94A3B8"
                                returnKeyType="search"
                                onSubmitEditing={
                                    handleSearch
                                }
                                className="ml-3 h-full flex-1 text-[14px] text-slate-800"
                            />

                            {searchInput ? (
                                <Pressable
                                    hitSlop={8}
                                    onPress={
                                        handleClearSearch
                                    }
                                >
                                    <Ionicons
                                        name="close-circle"
                                        size={20}
                                        color="#94A3B8"
                                    />
                                </Pressable>
                            ) : null}
                        </View>

                        <Pressable
                            className="h-[52px] w-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80"
                            onPress={handleSearch}
                        >
                            <Ionicons
                                name="search"
                                size={21}
                                color="#FFFFFF"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={
                            false
                        }
                        className="mt-4"
                        contentContainerStyle={{
                            gap: 8,
                        }}
                    >
                        <CategoryChip
                            label="Tất cả"
                            selected={
                                selectedCategoryId ===
                                null
                            }
                            onPress={() =>
                                handleCategoryPress(
                                    null,
                                )
                            }
                        />

                        {categories.map(
                            (category) => (
                                <CategoryChip
                                    key={
                                        category.id
                                    }
                                    label={
                                        category.name
                                    }
                                    selected={
                                        selectedCategoryId ===
                                        category.id
                                    }
                                    onPress={() =>
                                        handleCategoryPress(
                                            category.id,
                                        )
                                    }
                                />
                            ),
                        )}
                    </ScrollView>
                </View>

                {loading ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <ActivityIndicator
                            size="large"
                            color={colors.primary}
                        />

                        <Text className="mt-3 text-sm font-semibold text-slate-500">
                            Đang tải dữ liệu...
                        </Text>
                    </View>
                ) : shouldShowInitialState ? (
                    <EmptyState
                        icon="search-outline"
                        title="Tìm kiếm dịch vụ"
                        description="Nhập tên dịch vụ hoặc chọn một danh mục để xem kết quả."
                    />
                ) : (
                    <View className="mt-5">
                        {selectedCategoryId !==
                            null &&
                            filteredProviders.length >
                            0 ? (
                            <View className="mb-6">
                                <SectionTitle text="Cửa hàng thuộc danh mục" />

                                <FlatList
                                    horizontal
                                    data={
                                        filteredProviders
                                    }
                                    keyExtractor={(
                                        item,
                                    ) =>
                                        item.id.toString()
                                    }
                                    showsHorizontalScrollIndicator={
                                        false
                                    }
                                    contentContainerStyle={{
                                        gap: 12,
                                    }}
                                    renderItem={({
                                        item,
                                    }) => (
                                        <ProviderCard
                                            provider={
                                                item
                                            }
                                            onPress={() =>
                                                navigation.navigate(
                                                    "Login",
                                                )
                                            }
                                        />
                                    )}
                                />
                            </View>
                        ) : null}

                        <SectionTitle
                            text={
                                selectedCategoryId ===
                                    null
                                    ? "Dịch vụ phù hợp"
                                    : "Dịch vụ thuộc danh mục"
                            }
                        />

                        {filteredServices.length >
                            0 ? (
                            <View className="flex-row flex-wrap justify-between">
                                {filteredServices.map(
                                    (service) => {
                                        const provider =
                                            providers.find(
                                                (
                                                    item,
                                                ) =>
                                                    item.id ===
                                                    service.providerId,
                                            );

                                        return (
                                            <ServiceCard
                                                key={
                                                    service.id
                                                }
                                                service={
                                                    service
                                                }
                                                provider={
                                                    provider
                                                }
                                                onPress={
                                                    handleServicePress
                                                }
                                            />
                                        );
                                    },
                                )}
                            </View>
                        ) : (
                            <EmptyState
                                icon="search-outline"
                                title="Không tìm thấy dịch vụ"
                                description="Thử đổi từ khóa hoặc chọn một danh mục khác."
                            />
                        )}
                    </View>
                )}
            </View>
        </PublicLayout>
    );
}

type CategoryChipProps = {
    label: string;
    selected: boolean;
    onPress: () => void;
};

function CategoryChip({
    label,
    selected,
    onPress,
}: CategoryChipProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`rounded-full border px-4 py-2 active:opacity-75 ${selected
                ? "border-primary bg-primary"
                : "border-slate-200 bg-white"
                }`}
        >
            <Text
                className={`text-xs font-bold ${selected
                    ? "text-white"
                    : "text-slate-500"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

type ProviderCardProps = {
    provider: Provider;
    onPress: () => void;
};

function ProviderCard({
    provider,
    onPress,
}: ProviderCardProps) {
    return (
        <Pressable
            onPress={onPress}
            className="w-[132px] items-center rounded-2xl border border-slate-200 bg-white p-3 active:opacity-75"
        >
            <Image
                source={{
                    uri: provider.avatar,
                }}
                className="h-16 w-16 rounded-full bg-slate-100"
                resizeMode="cover"
            />

            <Text
                numberOfLines={2}
                className="mt-3 min-h-[38px] text-center text-xs font-extrabold leading-4 text-slate-800"
            >
                {provider.shopName}
            </Text>

            <Text
                numberOfLines={1}
                className="mt-1 text-[10px] text-primary"
            >
                {provider.categoryName}
            </Text>

            <View
                className={`mt-2 rounded-full px-2.5 py-1 ${provider.isOpen
                    ? "bg-emerald-50"
                    : "bg-slate-100"
                    }`}
            >
                <Text
                    className={`text-[10px] font-bold ${provider.isOpen
                        ? "text-emerald-600"
                        : "text-slate-400"
                        }`}
                >
                    {provider.isOpen
                        ? "Đang mở cửa"
                        : "Đã đóng cửa"}
                </Text>
            </View>
        </Pressable>
    );
}

type ServiceCardProps = {
    service: Service;
    provider?: Provider;
    onPress: () => void;
};

function ServiceCard({
    service,
    provider,
    onPress,
}: ServiceCardProps) {
    return (
        <Pressable
            onPress={onPress}
            className="mb-4 w-[48.5%] overflow-hidden rounded-2xl border border-slate-200 bg-white active:opacity-80"
        >
            <View className="relative h-[125px] bg-slate-100">
                <Image
                    source={{
                        uri: service.image,
                    }}
                    className="h-full w-full"
                    resizeMode="cover"
                />

                <View className="absolute bottom-2 left-2 rounded-lg bg-slate-900/80 px-2 py-1">
                    <Text className="text-[9px] font-bold text-white">
                        {service.categoryName}
                    </Text>
                </View>
            </View>

            <View className="p-3">
                <View className="flex-row items-center border-b border-slate-100 pb-2">
                    <Image
                        source={{
                            uri:
                                provider?.avatar ??
                                service.image,
                        }}
                        className="h-8 w-8 rounded-full bg-slate-100"
                    />

                    <Text
                        numberOfLines={1}
                        className="ml-2 flex-1 text-[12px] font-extrabold text-primary"
                    >
                        {provider?.shopName ??
                            "Cửa hàng"}
                    </Text>
                </View>

                <Text
                    numberOfLines={2}
                    className="mt-2 min-h-[40px] text-[13px] font-bold leading-5 text-slate-800"
                >
                    {service.name}
                </Text>

                <View className="mt-2 flex-row items-start">
                    <Ionicons
                        name="location-outline"
                        size={13}
                        color="#64748B"
                    />

                    <Text
                        numberOfLines={1}
                        className="ml-1 flex-1 text-[10px] text-slate-500"
                    >
                        {service.location}
                    </Text>
                </View>

                <View className="mt-2 flex-row flex-wrap items-center">
                    <Ionicons
                        name="star"
                        size={13}
                        color="#F59E0B"
                    />

                    <Text className="ml-1 text-[10px] font-bold text-amber-500">
                        {service.rating.toFixed(1)}
                    </Text>

                    <Text className="ml-1 text-[9px] text-slate-500">
                        ({service.ratingCount})
                    </Text>

                    <Text className="mx-1 text-[9px] text-slate-400">
                        •
                    </Text>

                    <Text className="text-[9px] text-slate-500">
                        Đã đặt{" "}
                        {service.bookingCount}
                    </Text>
                </View>

                <Pressable
                    className="mt-3 h-9 flex-row items-center justify-center rounded-xl bg-primary active:opacity-80"
                    onPress={onPress}
                >
                    <Ionicons
                        name="calendar-outline"
                        size={15}
                        color="#FFFFFF"
                    />

                    <Text className="ml-1.5 text-xs font-extrabold text-white">
                        Đặt ngay
                    </Text>
                </Pressable>
            </View>
        </Pressable>
    );
}

type SectionTitleProps = {
    text: string;
};

function SectionTitle({
    text,
}: SectionTitleProps) {
    return (
        <Text className="mb-3 text-xs font-black uppercase text-slate-800">
            {text}
        </Text>
    );
}

type EmptyStateProps = {
    icon: React.ComponentProps<
        typeof Ionicons
    >["name"];
    title: string;
    description: string;
};

function EmptyState({
    icon,
    title,
    description,
}: EmptyStateProps) {
    return (
        <View className="items-center justify-center px-8 py-20">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                <Ionicons
                    name={icon}
                    size={30}
                    color="#CBD5E1"
                />
            </View>

            <Text className="mt-4 text-base font-extrabold text-slate-700">
                {title}
            </Text>

            <Text className="mt-2 text-center text-sm leading-5 text-slate-400">
                {description}
            </Text>
        </View>
    );
}
