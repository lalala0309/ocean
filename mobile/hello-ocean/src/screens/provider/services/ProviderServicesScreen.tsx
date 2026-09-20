import {
    ArrowLeft,
    FolderCog,
    Package,
    Plus,
    Search,
} from "lucide-react-native";

import {
    useCallback,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getCategoriesByProvider,
    getPackagesByService,
    getServicesByCategoryIds,
    type ProviderService,
    type ProviderServiceCategory,
} from "../../../api/ServiceApi";

import {
    getProviderProfile,
} from "../../../api/ProviderApi";

import ProviderHeader from "../../../components/provider/ProviderHeader";

import {
    useAuth,
} from "../../../hooks/useAuth";

import ProviderLayout from "../../../layouts/ProviderLayout";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServices"
    >;

type ServiceWithPackages =
    ProviderService & {
        packageCount: number;
    };

export default function ProviderServicesScreen({
    navigation,
}: Props) {
    const {
        user,
    } = useAuth();

    const [
        categories,
        setCategories,
    ] = useState<
        ProviderServiceCategory[]
    >([]);

    const [
        services,
        setServices,
    ] = useState<
        ServiceWithPackages[]
    >([]);

    const [
        activeCategory,
        setActiveCategory,
    ] = useState<
        number | "ALL"
    >("ALL");

    const [
        searchText,
        setSearchText,
    ] = useState("");

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState<string | null>(
        null,
    );

    const loadServices =
        useCallback(async () => {
            try {
                setLoading(true);
                setError(null);

                const authId =
                    user?.authId;

                if (!authId) {
                    setCategories([]);
                    setServices([]);

                    setError(
                        "Không tìm thấy thông tin tài khoản Provider.",
                    );

                    return;
                }

                const profile =
                    await getProviderProfile(
                        authId,
                    );

                const categoryData =
                    await getCategoriesByProvider(
                        profile.profileId,
                    );

                setCategories(
                    Array.isArray(
                        categoryData,
                    )
                        ? categoryData
                        : [],
                );

                const categoryIds =
                    categoryData.map(
                        (category) =>
                            category.categoryId,
                    );

                const serviceData =
                    await getServicesByCategoryIds(
                        categoryIds,
                    );

                const withPackages =
                    await Promise.all(
                        serviceData.map(
                            async (
                                service,
                            ) => {
                                try {
                                    const packages =
                                        await getPackagesByService(
                                            service.serviceId,
                                        );

                                    return {
                                        ...service,

                                        packageCount:
                                            Array.isArray(
                                                packages,
                                            )
                                                ? packages.length
                                                : 0,
                                    };
                                } catch (
                                    packageError
                                ) {
                                    console.error(
                                        "LOAD PACKAGE COUNT ERROR:",
                                        service.serviceId,
                                        packageError,
                                    );

                                    return {
                                        ...service,
                                        packageCount: 0,
                                    };
                                }
                            },
                        ),
                    );

                setServices(
                    withPackages,
                );
            } catch (err: any) {
                console.error(
                    "LOAD PROVIDER SERVICES ERROR:",
                    err,
                );

                setCategories([]);
                setServices([]);

                setError(
                    err?.response?.data
                        ?.message ??
                        err?.message ??
                        "Không thể tải danh sách dịch vụ.",
                );
            } finally {
                setLoading(false);
            }
        }, [user?.authId]);

    useFocusEffect(
        useCallback(() => {
            void loadServices();
        }, [loadServices]),
    );

    const categoryFilters =
        useMemo(() => {
            return [
                {
                    id: "ALL" as const,
                    name: "Tất cả",
                    count:
                        services.length,
                },

                ...categories.map(
                    (category) => ({
                        id:
                            category.categoryId,

                        name:
                            category.name,

                        count:
                            services.filter(
                                (service) =>
                                    service.categoryId ===
                                    category.categoryId,
                            ).length,
                    }),
                ),
            ];
        }, [
            categories,
            services,
        ]);

    const filteredServices =
        useMemo(() => {
            const keyword =
                searchText
                    .trim()
                    .toLowerCase();

            return services.filter(
                (service) => {
                    const matchCategory =
                        activeCategory ===
                            "ALL" ||
                        service.categoryId ===
                            activeCategory;

                    const matchSearch =
                        !keyword ||
                        service.name
                            .toLowerCase()
                            .includes(
                                keyword,
                            ) ||
                        (
                            service.shortDescription ??
                            ""
                        )
                            .toLowerCase()
                            .includes(
                                keyword,
                            );

                    return (
                        matchCategory &&
                        matchSearch
                    );
                },
            );
        }, [
            services,
            activeCategory,
            searchText,
        ]);

    return (
        <ProviderLayout>
            <ProviderHeader/>

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        paddingBottom: 30,
                    }}
                >
                    {/* PAGE HEADER */}
                    <View className="px-5 pb-4 pt-6">
                        <View className="flex-row items-start">
                            <Pressable
                                onPress={() => navigation.goBack()}
                                className="
                                    mr-3
                                    h-10
                                    w-10
                                    items-center
                                    justify-center
                                    rounded-xl
                                    bg-white
                                    active:opacity-70
                                "
                            >
                                <ArrowLeft
                                    size={22}
                                    color="#2F416D"
                                />
                            </Pressable>

                            <View className="flex-1">
                                <Text className="text-[24px] font-black text-primary">
                                    Quản lý dịch vụ
                                </Text>

                                <Text className="mt-1.5 text-[12px] leading-5 text-text-secondary">
                                    Quản lý dịch vụ,
                                    gói dịch vụ và các
                                    cấu hình liên quan.
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* ACTIONS */}
                    <View className="flex-row gap-3 px-5">
                        <Pressable
                            onPress={() =>
                                navigation.navigate(
                                    "ProviderServiceForm",
                                    {},
                                )
                            }
                            className="
                                h-[40px]
                                flex-[1.35]
                                flex-row
                                items-center
                                justify-center
                                rounded-2xl
                                bg-primary
                                active:opacity-80
                            "
                        >
                            <Plus
                                size={19}
                                color="#FFFFFF"
                            />

                            <Text className="ml-2.5 text-[13px] font-bold text-white">
                                Thêm dịch vụ
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() =>
                                navigation.navigate(
                                    "ProviderServiceCategories",
                                )
                            }
                            className="
                                h-[40px]
                                flex-1
                                flex-row
                                items-center
                                justify-center
                                rounded-2xl
                                border
                                border-[#D7DEE8]
                                bg-white
                                active:bg-slate-50
                            "
                        >
                            <FolderCog
                                size={19}
                                color="#2F416D"
                            />

                            <Text className="ml-2.5 text-[13px] font-bold text-primary">
                                Loại dịch vụ
                            </Text>
                        </Pressable>
                    </View>

                    {/* SEARCH */}
                    <View className="mt-5 px-5">
                        <View
                            className="
                                flex-row
                                items-center
                                rounded-xl
                                border
                                border-border
                                bg-white
                                px-3
                            "
                        >
                            <Search
                                size={17}
                                color="#94A3B8"
                            />

                            <TextInput
                                value={
                                    searchText
                                }
                                onChangeText={
                                    setSearchText
                                }
                                placeholder="Tìm dịch vụ..."
                                placeholderTextColor="#94A3B8"
                                className="ml-2 flex-1 py-3 text-[12px] text-text"
                            />
                        </View>
                    </View>

                    {/* CATEGORY FILTER */}
                    {!loading &&
                        !error && (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={
                                    false
                                }
                                className="mt-4"
                                contentContainerStyle={{
                                    paddingHorizontal: 20,
                                    gap: 8,
                                }}
                            >
                                {categoryFilters.map(
                                    (
                                        category,
                                    ) => {
                                        const active =
                                            category.id ===
                                            activeCategory;

                                        return (
                                            <Pressable
                                                key={
                                                    category.id
                                                }
                                                onPress={() =>
                                                    setActiveCategory(
                                                        category.id,
                                                    )
                                                }
                                                className={`
                                                    flex-row
                                                    items-center
                                                    rounded-full
                                                    border
                                                    px-3.5
                                                    py-2
                                                    ${
                                                        active
                                                            ? "border-primary bg-primary"
                                                            : "border-border bg-white"
                                                    }
                                                `}
                                            >
                                                <Text
                                                    className={`text-[11px] font-bold ${
                                                        active
                                                            ? "text-white"
                                                            : "text-text-secondary"
                                                    }`}
                                                >
                                                    {
                                                        category.name
                                                    }
                                                </Text>

                                                <View
                                                    className={`ml-1.5 min-w-[20px] items-center rounded-full px-1.5 py-0.5 ${
                                                        active
                                                            ? "bg-white/15"
                                                            : "bg-[#EEF2F7]"
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-[9px] font-bold ${
                                                            active
                                                                ? "text-white"
                                                                : "text-primary"
                                                        }`}
                                                    >
                                                        {
                                                            category.count
                                                        }
                                                    </Text>
                                                </View>
                                            </Pressable>
                                        );
                                    },
                                )}
                            </ScrollView>
                        )}

                    {/* SPACING AFTER FILTER */}
                    <View className="h-6" />

                    {/* LOADING */}
                    {loading && (
                        <View className="items-center px-5 py-12">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[12px] text-text-secondary">
                                Đang tải dịch
                                vụ...
                            </Text>
                        </View>
                    )}

                    {/* ERROR */}
                    {!loading &&
                        error && (
                            <View className="mx-5 rounded-2xl border border-red-100 bg-white p-5">
                                <Text className="text-center text-[12px] font-semibold text-red-500">
                                    {error}
                                </Text>

                                <Pressable
                                    onPress={() =>
                                        void loadServices()
                                    }
                                    className="mt-4 items-center rounded-xl bg-primary py-2.5"
                                >
                                    <Text className="text-[12px] font-bold text-white">
                                        Thử lại
                                    </Text>
                                </Pressable>
                            </View>
                        )}

                    {/* EMPTY */}
                    {!loading &&
                        !error &&
                        filteredServices.length ===
                            0 && (
                            <View className="mx-5 items-center rounded-2xl border border-border bg-white px-5 py-10">
                                <Package
                                    size={30}
                                    color="#94A3B8"
                                />

                                <Text className="mt-3 text-[13px] font-bold text-text">
                                    Không có dịch
                                    vụ
                                </Text>

                                <Text className="mt-1 text-center text-[11px] text-text-secondary">
                                    Không tìm thấy
                                    dịch vụ phù hợp.
                                </Text>
                            </View>
                        )}

                    {/* SERVICE LIST */}
                    {!loading &&
                        !error &&
                        filteredServices.length >
                            0 && (
                            <View className="gap-4 px-5">
                                {filteredServices.map(
                                    (
                                        service,
                                    ) => (
                                        <ServiceCard
                                            key={
                                                service.serviceId
                                            }
                                            service={
                                                service
                                            }
                                            onPress={() =>
                                                navigation.navigate(
                                                    "ProviderServiceDetail",
                                                    {
                                                        serviceId:
                                                            service.serviceId,
                                                    },
                                                )
                                            }
                                        />
                                    ),
                                )}
                            </View>
                        )}
                </ScrollView>
            </View>
        </ProviderLayout>
    );
}

type ServiceCardProps = {
    service: ServiceWithPackages;
    onPress?: () => void;
};

function ServiceCard({
    service,
    onPress,
}: ServiceCardProps) {
    const imageUrl =
        resolveImageUrl(
            service.imageUrl,
        );

    return (
        <Pressable
            onPress={onPress}
            className="
                overflow-hidden
                rounded-2xl
                border
                border-border
                bg-white
                active:opacity-85
            "
        >
            {/* IMAGE */}
            <View className="h-[155px] bg-slate-100">
                {imageUrl ? (
                    <Image
                        source={{
                            uri: imageUrl,
                        }}
                        className="h-full w-full"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="h-full w-full items-center justify-center bg-[#EEF2F7]">
                        <Package
                            size={32}
                            color="#94A3B8"
                        />
                    </View>
                )}

                <View className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1">
                    <Text className="text-[10px] font-bold text-white">
                        {service.categoryName}
                    </Text>
                </View>

                <View
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 ${
                        service.isActive
                            ? "bg-emerald-50"
                            : "bg-red-50"
                    }`}
                >
                    <Text
                        className={`text-[10px] font-bold ${
                            service.isActive
                                ? "text-emerald-600"
                                : "text-red-500"
                        }`}
                    >
                        {service.isActive
                            ? "Hoạt động"
                            : "Tạm dừng"}
                    </Text>
                </View>
            </View>

            {/* CONTENT */}
            <View className="p-4">
                <Text
                    numberOfLines={1}
                    className="text-[15px] font-black text-text"
                >
                    {service.name}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1.5 text-[11px] leading-5 text-text-secondary"
                >
                    {service.shortDescription?.trim()
                        ? service.shortDescription
                        : "Chưa có mô tả ngắn."}
                </Text>

                <View className="mt-4 flex-row items-center justify-between">
                    <View className="flex-row items-center rounded-xl bg-[#EEF2F7] px-3 py-2">
                        <Package
                            size={14}
                            color="#2F416D"
                        />

                        <Text className="ml-1.5 text-[11px] font-bold text-primary">
                            {
                                service.packageCount
                            }{" "}
                            gói
                        </Text>
                    </View>

                    <Text className="text-[11px] font-bold text-primary">
                        Xem chi tiết →
                    </Text>
                </View>
            </View>
        </Pressable>
    );
}

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
        path.startsWith(
            "http://",
        ) ||
        path.startsWith(
            "https://",
        )
    ) {
        return path;
    }

    return `${API_BASE_URL}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
}