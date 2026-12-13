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
            <ProviderHeader />

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ paddingBottom: 32 }}
                >
                    {/* Tiêu đề trang */}
                    <View className="flex-row items-center gap-3 px-5 pb-4 pt-5">
                        <Pressable
                            onPress={() => navigation.goBack()}
                            accessibilityLabel="Quay lại"
                            className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                        >
                            <ArrowLeft size={18} color="#2F416D" />
                        </Pressable>

                        <View className="flex-1">
                            <Text className="text-[19px] font-bold text-[#2F416D]">
                                Quản lý dịch vụ
                            </Text>
                            <Text className="mt-1 text-[11px] leading-4 text-[#475569]">
                                Quản lý dịch vụ, gói dịch vụ và các cấu hình liên quan.
                            </Text>
                        </View>
                    </View>

                    {/* Thao tác quản lý */}
                    <View className="flex-row gap-2.5 px-5">
                        <Pressable
                            onPress={() => navigation.navigate("ProviderServiceForm", {})}
                            className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                        >
                            <Plus size={16} color="#FFFFFF" />
                            <Text className="ml-2 text-[12px] font-semibold text-white">
                                Thêm dịch vụ
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => navigation.navigate("ProviderServiceCategories")}
                            className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                        >
                            <FolderCog size={16} color="#2F416D" />
                            <Text className="ml-2 text-[12px] font-semibold text-[#2F416D]">
                                Loại dịch vụ
                            </Text>
                        </Pressable>
                    </View>

                    {/* Tìm kiếm và lọc theo loại dịch vụ */}
                    <View className="mt-3 px-5">
                        <View className="min-h-[42px] flex-row items-center rounded-xl border border-[#D9E6F2] bg-white px-3">
                            <Search size={16} color="#64748B" />
                            <TextInput
                                value={searchText}
                                onChangeText={setSearchText}
                                placeholder="Tìm dịch vụ..."
                                placeholderTextColor="#64748B"
                                className="ml-2 flex-1 py-2.5 text-[12px] text-[#2F416D]"
                            />
                        </View>
                    </View>

                    {!loading && !error && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            className="mt-3"
                            contentContainerStyle={{ paddingHorizontal: 20, gap: 7 }}
                        >
                            {categoryFilters.map((category) => {
                                const active = category.id === activeCategory;

                                return (
                                    <Pressable
                                        key={category.id}
                                        onPress={() => setActiveCategory(category.id)}
                                        accessibilityState={{ selected: active }}
                                        className={`min-h-[34px] flex-row items-center rounded-xl border px-3 py-1.5 ${
                                            active
                                                ? "border-[#2F416D] bg-[#2F416D]"
                                                : "border-[#D9E6F2] bg-white"
                                        }`}
                                    >
                                        <Text className={`text-[11px] font-semibold ${active ? "text-white" : "text-[#475569]"}`}>
                                            {category.name}
                                        </Text>
                                        <View className={`ml-1.5 min-w-[20px] items-center rounded-md px-1.5 py-0.5 ${active ? "bg-white/20" : "bg-[#EEF2F7]"}`}>
                                            <Text className={`text-[10px] font-medium ${active ? "text-white" : "text-[#2F416D]"}`}>
                                                {category.count}
                                            </Text>
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    )}

                    {/* Danh sách và các trạng thái tải dữ liệu */}
                    <View className="mt-4 px-5">
                        {loading && (
                            <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white py-8">
                                <ActivityIndicator size="small" color="#2F416D" />
                                <Text className="mt-3 text-[11px] text-[#475569]">
                                    Đang tải dịch vụ...
                                </Text>
                            </View>
                        )}

                        {!loading && error && (
                            <View className="rounded-2xl border border-red-100 bg-white p-4">
                                <Text className="text-center text-[12px] font-medium text-red-700">
                                    {error}
                                </Text>
                                <Pressable
                                    onPress={() => void loadServices()}
                                    className="mt-3 items-center rounded-xl bg-[#2F416D] py-2.5"
                                >
                                    <Text className="text-[12px] font-semibold text-white">
                                        Thử lại
                                    </Text>
                                </Pressable>
                            </View>
                        )}

                        {!loading && !error && filteredServices.length === 0 && (
                            <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white px-5 py-8">
                                <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                    <Package size={22} color="#587C8D" />
                                </View>
                                <Text className="mt-3 text-[13px] font-semibold text-[#2F416D]">
                                    Không có dịch vụ
                                </Text>
                                <Text className="mt-1 text-center text-[11px] text-[#64748B]">
                                    Không tìm thấy dịch vụ phù hợp.
                                </Text>
                            </View>
                        )}

                        {!loading && !error && filteredServices.length > 0 && (
                            <View className="gap-2.5">
                                {filteredServices.map((service) => (
                                    <ServiceCard
                                        key={service.serviceId}
                                        service={service}
                                        onPress={() => navigation.navigate("ProviderServiceDetail", {
                                            serviceId: service.serviceId,
                                        })}
                                    />
                                ))}
                            </View>
                        )}
                    </View>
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
            className="rounded-2xl border border-[#D9E6F2] bg-white p-3 active:opacity-80"
        >
            {/* Ảnh và thông tin dịch vụ */}
            <View className="flex-row items-start gap-3">
                <View className="h-[88px] w-[88px] overflow-hidden rounded-xl bg-[#EEF2F7]">
                    {imageUrl ? (
                        <Image
                            source={{ uri: imageUrl }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <View className="h-full w-full items-center justify-center">
                            <Package size={26} color="#587C8D" />
                        </View>
                    )}
                </View>

                <View className="flex-1">
                    <Text
                        numberOfLines={2}
                        className="text-[13px] font-semibold leading-[18px] text-[#2F416D]"
                    >
                        {service.name}
                    </Text>

                    <View className="mt-1.5 flex-row flex-wrap items-center gap-1.5">
                        <View className="max-w-full rounded-md bg-[#EEF2F7] px-2 py-1">
                            <Text className="text-[10px] font-medium text-[#475569]">
                                {service.categoryName}
                            </Text>
                        </View>
                        <View className={`rounded-md px-2 py-1 ${service.isActive ? "bg-[#ECF8F1]" : "bg-[#FFF0F0]"}`}>
                            <Text className={`text-[10px] font-medium ${service.isActive ? "text-[#276749]" : "text-[#B45360]"}`}>
                                {service.isActive ? "Hoạt động" : "Tạm dừng"}
                            </Text>
                        </View>
                    </View>

                    <Text
                        numberOfLines={2}
                        className="mt-1.5 text-[11px] leading-4 text-[#475569]"
                    >
                        {service.shortDescription?.trim()
                            ? service.shortDescription
                            : "Chưa có mô tả ngắn."}
                    </Text>
                </View>
            </View>

            {/* Số gói và liên kết chi tiết */}
            <View className="mt-3 flex-row items-center justify-between border-t border-[#EDF2F5] pt-2.5">
                <View className="flex-row items-center gap-1.5">
                    <Package size={14} color="#587C8D" />
                    <Text className="text-[11px] font-medium text-[#475569]">
                        {service.packageCount} gói
                    </Text>
                </View>
                <Text className="text-[11px] font-semibold text-[#2F416D]">
                    Xem chi tiết →
                </Text>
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